"""Verify the production editor from the repo root: python plans/20261230-image-text/browser-check.py.

Requires Playwright, Pillow and Microsoft Edge. Optional output directory argument
keeps the verified PNGs and screenshots.
"""
from base64 import b64decode
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from threading import Thread

from PIL import Image, ImageChops
from playwright.sync_api import expect, sync_playwright


def verify(output):
    width, height = 1200, 800
    fixture = BytesIO()
    Image.new('RGB', (width, height), '#20242c').save(fixture, 'PNG')
    png = fixture.getvalue()

    class ImageHost(SimpleHTTPRequestHandler):
        def do_GET(self):
            self.send_response(200)
            self.send_header('Content-Type', 'image/png')
            if self.path == '/allowed.png':
                self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            self.wfile.write(png)

    root = Path(__file__).resolve().parents[2]
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=root)) as site, \
            ThreadingHTTPServer(('127.0.0.1', 0), ImageHost) as host, sync_playwright() as playwright:
        for server in (site, host):
            Thread(target=server.serve_forever, daemon=True).start()
        base = f'http://127.0.0.1:{site.server_port}'
        remote = f'http://127.0.0.1:{host.server_port}'
        browser = playwright.chromium.launch(channel='msedge')
        context = browser.new_context(permissions=['clipboard-read', 'clipboard-write'], viewport={'width': 1280, 'height': 1000})
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(base + '/#tools')
        page.locator('.tool-collection').get_by_role('link', name='Image Text Editor').click()
        expect(page.get_by_role('heading', name='Image Text Editor')).to_be_visible()
        assert page.url.endswith('#tools/image-text')
        upload = page.get_by_label('Upload image')
        upload.set_input_files({'name': 'fixture.png', 'mimeType': 'image/png', 'buffer': png})
        canvas = page.get_by_role('img', name='Edited image preview')
        expect(canvas).to_be_visible()
        text = page.get_by_role('textbox', name='Text', exact=True)
        size = page.get_by_label('Size (px)')
        color = page.get_by_label('Color', exact=True)
        x_field = page.get_by_label('X (px)')
        y_field = page.get_by_label('Y (px)')

        def position(x, y):
            canvas.scroll_into_view_if_needed()
            rect = canvas.bounding_box()
            assert 0 < rect['width'] < width
            return rect['x'] + rect['width'] * x / width, rect['y'] + rect['height'] * y / height

        page.mouse.click(*position(120, 160))
        text.fill('Tiếng Việt: Xin chào!')
        size.fill('64')
        color.fill('#ff3030')
        page.mouse.click(*position(720, 460))
        text.fill('Đà Nẵng')
        size.fill('92')
        color.fill('#2bff64')
        page.mouse.move(*position(145, 182))
        page.mouse.down()
        page.mouse.move(*position(265, 262), steps=5)
        page.mouse.up()
        expect(text).to_have_value('Tiếng Việt: Xin chào!')
        first_anchor = (int(x_field.input_value()), int(y_field.input_value()))
        assert all(abs(actual - expected) <= 2 for actual, expected in zip(first_anchor, (240, 240))), first_anchor
        page.get_by_label('Layer', exact=True).select_option(index=1)
        expect(text).to_have_value('Đà Nẵng')
        second_anchor = (int(x_field.input_value()), int(y_field.input_value()))
        assert all(abs(actual - expected) <= 2 for actual, expected in zip(second_anchor, (720, 460))), second_anchor

        download = page.get_by_role('button', name='Download PNG')
        copy = page.get_by_role('button', name='Copy image')
        with page.expect_download() as download_event:
            download.click()
        path = output / 'edited-image.png'
        download_event.value.save_as(path)
        exported = Image.open(path).convert('RGBA')
        assert exported.size == (width, height)

        def ink_box(rgb):
            mask = Image.new('L', exported.size)
            mask.putdata([255 if pixel[:3] == rgb else 0 for pixel in exported.getdata()])
            return mask.getbbox()

        red, green = ink_box((255, 48, 48)), ink_box((43, 255, 100))
        assert red and abs(first_anchor[0] - red[0]) < 12 and abs(first_anchor[1] - red[1]) < 30, red
        assert green and abs(second_anchor[0] - green[0]) < 12 and abs(second_anchor[1] - green[1]) < 30, green
        assert green[3] - green[1] > red[3] - red[1]
        preview_png = b64decode(canvas.evaluate('(canvas) => canvas.toDataURL()').split(',')[1])
        assert Image.open(BytesIO(preview_png)).convert('RGBA').tobytes() == exported.tobytes()

        copy.click()
        expect(page.get_by_role('status').filter(has_text='Image copied to clipboard.')).to_be_visible()
        clipboard = page.evaluate('''async () => {
            const [item] = await navigator.clipboard.read();
            return Array.from(new Uint8Array(await (await item.getType('image/png')).arrayBuffer()));
        }''')
        copied = Image.open(BytesIO(bytes(clipboard))).convert('RGBA')
        assert copied.size == exported.size and not ImageChops.difference(copied.convert('RGB'), exported.convert('RGB')).getbbox()

        url = page.get_by_label('Direct image URL')
        url.fill('not an image URL')
        page.get_by_role('button', name='Load URL').click()
        invalid_url = page.get_by_text('Enter a direct image URL that starts with http:// or https://.')
        expect(invalid_url).to_be_visible()
        expect(canvas).to_be_visible()
        expect(text).to_have_value('Đà Nẵng')
        page.evaluate("() => { navigator.clipboard.write = () => Promise.reject(new DOMException('Denied', 'NotAllowedError')); }")
        page.get_by_role('button', name='Copied', exact=True).or_(copy).click()
        expect(page.get_by_text('Could not copy the image. Use Download PNG instead.')).to_be_visible()
        expect(invalid_url).to_have_count(0)
        with page.expect_download() as fallback:
            download.click()
        assert Image.open(fallback.value.path()).convert('RGBA').tobytes() == exported.tobytes()
        expect(page.get_by_text('PNG downloaded.')).to_be_visible()
        page.screenshot(path=output / 'editor-desktop.png')

        url.fill(remote + '/blocked.png')
        page.get_by_role('button', name='Load URL').click()
        expect(page.get_by_text('This image host blocks export.', exact=False)).to_be_visible()
        expect(download).to_be_disabled()
        upload.set_input_files({'name': 'fixture.png', 'mimeType': 'image/png', 'buffer': png})
        expect(download).to_be_enabled()
        url.fill(remote + '/allowed.png')
        page.get_by_role('button', name='Load URL').click()
        expect(text).to_have_count(0)
        expect(download).to_be_enabled()
        assert not errors, errors

        mobile = browser.new_context(viewport={'width': 320, 'height': 740}, is_mobile=True, has_touch=True, color_scheme='light')
        touch = mobile.new_page()
        touch.goto(base + '/chat/#tools/image-text')
        touch.get_by_label('Upload image').set_input_files({'name': 'fixture.png', 'mimeType': 'image/png', 'buffer': png})
        surface = touch.get_by_role('img', name='Edited image preview')
        surface.tap(position={'x': 30, 'y': 45})
        touch.get_by_role('textbox', name='Text', exact=True).fill('Cộng hòa')
        surface.scroll_into_view_if_needed()
        box = surface.bounding_box()
        cdp = mobile.new_cdp_session(touch)
        point = {'x': box['x'] + 34, 'y': box['y'] + 50}
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [point]})
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': point['x'] + 30, 'y': point['y'] + 18}]})
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        mobile_anchor = int(touch.get_by_label('X (px)').input_value())
        assert abs(mobile_anchor - 60 * width / box['width']) <= 5, mobile_anchor
        assert touch.evaluate('document.documentElement.scrollWidth === innerWidth')
        touch.screenshot(path=output / 'editor-mobile.png')
        print(f'PASS: both production routes, scaled mouse and touch placement, {width}x{height} PNG, red {red}, green {green}, actual clipboard pixels, clipboard denial, CORS and upload fallback')
        browser.close()
        for server in (site, host):
            server.shutdown()


if __name__ == '__main__':
    if len(sys.argv) > 1:
        directory = Path(sys.argv[1])
        directory.mkdir(parents=True, exist_ok=True)
        verify(directory)
    else:
        with TemporaryDirectory() as directory:
            verify(Path(directory))
