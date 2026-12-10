// Production integration check. Usage: node browser-check.mjs <artifact-directory> [base-url]
// Uses a local Chromium browser and Node's built-in CDP/WebSocket support.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const output = process.argv[2] && resolve(process.argv[2]);
const base = process.argv[3] || 'http://127.0.0.1:5000';
if (!output) throw new Error('Provide an artifact output directory.');
mkdirSync(output, { recursive: true });
const profile = mkdtempSync(join(output, 'browser-profile-'));
const browserPath = process.env.CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const browser = spawn(browserPath, [
  '--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile,
  '--no-first-run', '--no-default-browser-check', 'about:blank'
], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
let socket;
const errors = [];
try {
  const endpoint = await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Browser startup timed out')), 15000);
    let log = '';
    browser.stderr.on('data', data => {
      log += data;
      const match = log.match(/DevTools listening on (ws:\/\/\S+)/);
      if (match) { clearTimeout(timeout); resolve(match[1]); }
    });
    browser.on('error', reject);
  });
  socket = new WebSocket(endpoint);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let next = 0;
  const pending = new Map();
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails);
    if (!pending.has(message.id)) return;
    const { resolve, reject, timeout } = pending.get(message.id);
    pending.delete(message.id);
    clearTimeout(timeout);
    message.error ? reject(new Error(message.error.message)) : resolve(message.result);
  };
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const id = ++next;
    const timeout = setTimeout(() => { pending.delete(id); reject(new Error(method + ' timed out')); }, 15000);
    pending.set(id, { resolve, reject, timeout });
    socket.send(JSON.stringify({ id, method, params, sessionId }));
  });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const command = (method, params) => send(method, params, sessionId);
  const evaluate = async (expression, userGesture = false) => {
    const result = await command('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture });
    if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
    return result.result.value;
  };
  const waitFor = expression => evaluate(`new Promise((resolve, reject) => {
    const deadline = Date.now() + 8000;
    const interval = setInterval(() => {
      if (${expression}) { clearInterval(interval); resolve(true); }
      else if (Date.now() > deadline) { clearInterval(interval); reject('Condition timed out: ' + ${JSON.stringify(expression)}); }
    }, 30);
  })`);
  const click = async selector => {
    const point = await evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); el.scrollIntoView({block:'center'}); const r = el.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}; })()`);
    await command('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', clickCount: 1, ...point });
    await command('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', clickCount: 1, ...point });
  };
  const edit = (selector, value) => evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    Object.getOwnPropertyDescriptor(el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(value)});
    el.dispatchEvent(new Event('input', {bubbles:true}));
  })()`);
  const closeSettings = async () => {
    await evaluate('document.querySelector(".code-image-popover:popover-open")?.hidePopover()');
    await waitFor('!document.querySelector(".code-image-popover:popover-open")');
  };
  const settings = async kind => {
    const title = { background: 'Background', code: 'Code style', size: 'Canvas size', options: 'Options' }[kind];
    if (await evaluate(`document.querySelector('.code-image-popover:popover-open h3')?.textContent === ${JSON.stringify(title)}`)) return;
    await closeSettings();
    await click(`[data-panel="${kind}"]`);
    await waitFor(`document.querySelector('.code-image-popover:popover-open h3')?.textContent === ${JSON.stringify(title)}`);
  };
  const reset = async () => {
    await settings('options');
    await click('.code-image-reset');
    await closeSettings();
  };
  const select = async (label, value) => {
    if (label !== 'Export scale') await settings(({ Language: 'options', Theme: 'code', 'Font size': 'code', 'Canvas width': 'size' })[label]);
    if (label === 'Theme') await click(`[data-theme="${value}"]`);
    else await evaluate(`(() => {
      const el = ${label === 'Export scale' ? 'document.querySelector("[aria-label=\\"Export scale\\"]")' : `[...document.querySelectorAll('.code-image-settings label')].find(el => el.firstChild.textContent === ${JSON.stringify(label)}).querySelector('select')`};
      el.value = ${JSON.stringify(String(value))}; el.dispatchEvent(new Event('change', {bubbles:true}));
    })()`);
    await closeSettings();
  };
  const screenshot = async name => {
    const result = await command('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(output, name + '.png'), Buffer.from(result.data, 'base64'));
  };
  const open = async path => {
    await command('Page.navigate', { url: base + path });
    await waitFor('document.querySelector(".code-image-stage canvas:not([hidden])")');
  };
  await command('Page.enable');
  await command('Runtime.enable');
  await command('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: output });
  await send('Browser.grantPermissions', { origin: base, permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'] });
  await open('/#tools/code-image');

  // Layout, appearance and touch sizes, including the smallest supported width.
  for (const theme of ['dark', 'light']) {
    await evaluate(`window.PortfolioAppearance.setPreference(${JSON.stringify(theme)})`);
    for (const [width, height] of [[320, 740], [375, 812], [768, 1024], [1024, 900], [1440, 900]]) {
      await command('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
      await evaluate('document.querySelector(".catalog-scroll").scrollTop = 0');
      assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true, `${theme} ${width} document overflow`);
      assert.equal(await evaluate('document.querySelector(".catalog-scroll").scrollWidth <= document.querySelector(".catalog-scroll").clientWidth'), true, `${theme} ${width} content overflow`);
      assert.equal(await evaluate('[...document.querySelectorAll(".code-image-page button,.code-image-page select,.code-image-page input")].every(el => el.getBoundingClientRect().height >= 43.9)'), true, '44px controls');
      await screenshot(`${theme}-${width}`);
      if ([320, 375, 1440].includes(width)) {
        for (const kind of ['background', 'code', 'options', 'size']) {
          await settings(kind);
          assert.equal(await evaluate(`(() => {
            const el = document.querySelector('.code-image-popover:popover-open'); const r = el.getBoundingClientRect();
            return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && el.scrollWidth <= el.clientWidth;
          })()`), true, `${theme} ${width} ${kind} inspector fits`);
          assert.equal(await evaluate(`(() => {
            const el = document.querySelector('.code-image-popover');
            return [...el.querySelectorAll('button,select,input:not([type=checkbox]),.code-image-toggles label')].every(control => { const r = control.getBoundingClientRect(); return r.width >= 43.9 && r.height >= 43.9; });
          })()`), true, `${theme} ${width} ${kind} touch controls`);
          await screenshot(`${theme}-${width}-${kind}`);
          await click('[aria-label="Close settings"]');
          await waitFor('!document.querySelector(".code-image-popover:popover-open")');
        }
      }
    }
  }

  // All controls belong to Preview; the old persistent settings column is gone.
  assert.equal(await evaluate('document.querySelector(".code-image-controls")'), null);
  assert.equal(await evaluate('[...document.querySelectorAll(".code-image-page button,.code-image-page input,.code-image-page select")].every(el => Boolean(el.closest(".code-image-preview-panel")))'), true);
  assert.equal(await evaluate('document.querySelector(".code-image-resize-help")'), null);
  assert.equal(await evaluate('document.querySelectorAll("[aria-label=\\"Window title\\"]").length'), 1);
  await click('.code-image-inline-title');
  await edit('.code-image-inline-title', 'Tiếng Việt 👩‍💻.js');
  await command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  assert.equal(await evaluate('document.querySelector("canvas").getAttribute("aria-label")'), 'Code image preview: Tiếng Việt 👩‍💻.js');
  await click('.code-image-inline-title');
  await edit('.code-image-inline-title', 'discard.js');
  await command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  assert.equal(await evaluate('document.querySelector(".code-image-inline-title").value'), 'Tiếng Việt 👩‍💻.js', 'Escape rolls back title editing');
  await reset();

  await evaluate('document.querySelector("[data-panel=options]").focus()');
  await command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r', unmodifiedText: '\r' });
  await command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await waitFor('document.querySelector(".code-image-popover:popover-open")');
  await command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await waitFor('!document.querySelector(".code-image-popover:popover-open")');
  assert.equal(await evaluate('document.activeElement.dataset.panel'), 'options', 'Escape restores inspector trigger focus');
  await settings('background');
  await click('[data-panel="code"]');
  await waitFor('document.querySelector(".code-image-popover:popover-open h3")?.textContent === "Code style"');
  await click('[data-panel="code"]');
  await waitFor('!document.querySelector(".code-image-popover:popover-open")');
  for (const [width, height] of [[812, 375], [375, 568]]) {
    await command('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    for (const kind of ['background', 'options']) {
      await settings(kind);
      assert.equal(await evaluate(`(() => { const r = document.querySelector('.code-image-popover:popover-open').getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; })()`), true, `${width}x${height} short/landscape inspector fits`);
      await closeSettings();
    }
  }
  await command('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

  // A left click on the actual image opens the corresponding contextual inspector.
  const clickSurface = async region => {
    await closeSettings();
    const point = await evaluate(`(() => {
      const frame = document.querySelector('.code-image-frame'); frame.scrollIntoView({block:'center'});
      const surface = document.querySelector('.code-image-surface'); const r = surface.getBoundingClientRect();
      const scale = new DOMMatrix(getComputedStyle(surface).transform).a;
      const card = document.querySelector('.code-image-window-target');
      return ${region === 'background' ? '{x:r.x+24*scale,y:r.y+96*scale}' : '{x:r.x+(parseFloat(card.style.left)+24)*scale,y:r.y+(parseFloat(card.style.top)+26)*scale}'};
    })()`);
    await command('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', clickCount: 1, ...point });
    await command('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', clickCount: 1, ...point });
    await waitFor('document.querySelector(".code-image-popover:popover-open")');
  };
  await clickSurface('background');
  assert.equal(await evaluate('document.querySelector(".code-image-popover h3").textContent'), 'Background');
  await click('[aria-label="Ocean background"]');
  assert.equal(await evaluate('document.querySelector("[aria-label=\\"Ocean background\\"]").getAttribute("aria-pressed")'), 'true');
  await edit('.code-image-custom-colors input', '#abcdef');
  assert.equal(await evaluate('document.querySelector(".code-image-custom-colors input").value'), '#abcdef');
  assert.equal(await evaluate('document.querySelector("[aria-label=\\"Ocean background\\"]").getAttribute("aria-pressed")'), 'false');
  await command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await waitFor('!document.querySelector(".code-image-popover:popover-open")');
  await clickSurface('code');
  assert.equal(await evaluate('document.querySelector(".code-image-popover h3").textContent'), 'Code style');
  await click('[data-theme="paper"]');
  assert.equal(await evaluate('document.querySelector("[data-theme=paper]").getAttribute("aria-pressed")'), 'true');
  await closeSettings();
  await reset();

  // The only source editor sits over the code in the preview and retains native editing.
  assert.equal(await evaluate('document.querySelectorAll(".code-image-page textarea").length'), 1);
  assert.equal(await evaluate('Boolean(document.querySelector(".code-image-surface #code-image-source"))'), true);
  await click('#code-image-source');
  await command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'End', code: 'End', modifiers: 2, windowsVirtualKeyCode: 35 });
  await command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'End', code: 'End', modifiers: 2, windowsVirtualKeyCode: 35 });
  await command('Input.insertText', { text: '\n// Edited right in the image: Tiếng Việt 👩‍💻' });
  await waitFor('document.querySelector("#code-image-source").value.includes("Edited right in the image")');
  assert.equal(await evaluate('document.activeElement.id'), 'code-image-source');
  await command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'z', code: 'KeyZ', modifiers: 2, windowsVirtualKeyCode: 90 });
  await command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'z', code: 'KeyZ', modifiers: 2, windowsVirtualKeyCode: 90 });
  await waitFor('!document.querySelector("#code-image-source").value.includes("Edited right in the image")');
  for (const sample of ['x'.repeat(600), ' '.repeat(200) + 'x', 'a\tb\tvalue\n' + 'Tiếng Việt 👩‍💻 你好 '.repeat(30)]) {
    await edit('#code-image-source', sample);
    assert.equal(await evaluate('document.querySelector("#code-image-source").value'), sample, 'Source stays literal, including tabs');
    const textHeights = await evaluate(`(() => {
      const editor = document.querySelector('#code-image-source');
      const copy = editor.cloneNode(); copy.removeAttribute('id'); copy.value = editor.value;
      copy.style.height = '0px'; copy.style.visibility = 'hidden'; editor.parentElement.append(copy);
      const result = { native: copy.scrollHeight, canvas: parseFloat(editor.style.height) - 2 }; copy.remove();
      return result;
    })()`);
    assert.equal(textHeights.native, textHeights.canvas, 'Native caret rows match the highlighted canvas, including whitespace');
  }
  await click('.code-image-source-heading button:first-of-type');

  const geometry = () => evaluate(`(() => {
    const editor = document.querySelector('#code-image-source');
    const card = document.querySelector('.code-image-window-target');
    const canvas = document.querySelector('.code-image-stage canvas');
    return { x: parseFloat(card.style.left), y: parseFloat(card.style.top), width: canvas.width, height: canvas.height, editorWidth: editor.style.width, editorHeight: editor.style.height };
  })()`);
  const drag = async (direction, dx, dy, touch = false, cancel = false) => {
    const point = await evaluate(`(() => {
      const el = document.querySelector('.handle-${direction}'); el.scrollIntoView({block:'center',inline:'center'});
      const r = el.getBoundingClientRect();
      return {x:r.x+r.width/2,y:r.y+r.height/2,scale:new DOMMatrix(getComputedStyle(document.querySelector('.code-image-surface')).transform).a};
    })()`);
    if (touch) {
      const finger = { x: point.x, y: point.y, id: 0 };
      await command('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [finger] });
      await command('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...finger, x: point.x + dx, y: point.y + dy }] });
      await command('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else {
      await command('Input.dispatchMouseEvent', { type: 'mouseMoved', x: point.x, y: point.y });
      await command('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', buttons: 1, clickCount: 1, x: point.x, y: point.y });
      for (let step = 1; step <= 4; step++) await command('Input.dispatchMouseEvent', { type: 'mouseMoved', buttons: 1, x: point.x + dx * step / 4, y: point.y + dy * step / 4 });
      if (cancel) {
        await command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
        await command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
      }
      await command('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', clickCount: 1, x: point.x + dx, y: point.y + dy });
    }
    await waitFor('!document.querySelector(".code-image-stage.is-resizing")');
    return point.scale;
  };
  for (const direction of ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']) {
    await reset();
    const before = await geometry();
    const dx = direction.includes('w') ? -12 : direction.includes('e') ? 12 : 0;
    const dy = direction.includes('n') ? -12 : direction.includes('s') ? 12 : 0;
    const scale = await drag(direction, dx, dy);
    const after = await geometry();
    const x = dx ? Math.round(12 / scale) : 0;
    const y = dy ? Math.round(12 / scale) : 0;
    assert.equal(after.x, before.x + x, direction + ' horizontal drag');
    assert.equal(after.y, before.y + y, direction + ' vertical drag');
    assert.equal(after.width, before.width + x * 2, direction + ' canvas width');
    assert.equal(after.height, before.height + y * 2, direction + ' canvas height');
    assert.equal(after.editorWidth, before.editorWidth, direction + ' keeps code width');
    assert.equal(after.editorHeight, before.editorHeight, direction + ' keeps code wrapping');
  }
  await reset();
  const originalGeometry = await geometry();
  await drag('se', 30, 25, false, true);
  assert.deepEqual(await geometry(), originalGeometry, 'Escape cancels the current resize');
  await evaluate('document.querySelector(".handle-e").focus()');
  await command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight', code: 'ArrowRight', modifiers: 8, windowsVirtualKeyCode: 39 });
  await command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowRight', code: 'ArrowRight', modifiers: 8, windowsVirtualKeyCode: 39 });
  assert.equal((await geometry()).x, 58, 'Shift and arrow resize by 10 px');
  await click('.code-image-export button:not(.code-image-primary)');
  await waitFor('document.querySelector(".code-image-heading").textContent.includes("Image copied")');
  assert.deepEqual(await evaluate(`(async () => {
    const items = await navigator.clipboard.read();
    const bitmap = await createImageBitmap(await items[0].getType('image/png'));
    return {width: bitmap.width, height: bitmap.height};
  })()`, true), { width: 1480, height: 964 }, 'PNG export follows the resized background');
  await screenshot('inline-resized-desktop');
  await reset();
  await command('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 1, mobile: true });
  await command('Emulation.setTouchEmulationEnabled', { enabled: true });
  const touchScale = await drag('se', 10, 10, true);
  assert.equal((await geometry()).x, 48 + Math.round(10 / touchScale), 'Touch resizes horizontally');
  assert.equal((await geometry()).y, 48 + Math.round(10 / touchScale), 'Touch resizes vertically');
  await screenshot('inline-resized-mobile');
  await click('.code-image-inline-title');
  assert.equal(await evaluate('document.activeElement.classList.contains("code-image-inline-title")'), true, 'Mobile title is editable with one tap');
  await edit('.code-image-inline-title', 'mobile.js');
  await screenshot('inline-title-mobile');
  await command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  assert.equal(await evaluate('document.querySelector("canvas").getAttribute("aria-label")'), 'Code image preview: mobile.js');
  await command('Emulation.setTouchEmulationEnabled', { enabled: false });
  await command('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await reset();

  // A real browser download must match the displayed export dimensions.
  await click('.code-image-primary');
  await waitFor('document.querySelector(".code-image-heading").textContent.includes("PNG downloaded.")');
  const png = await evaluate(`(async () => {
    const canvas = document.querySelector('canvas');
    const preview = canvas.toDataURL('image/png');
    return { width:canvas.width, height:canvas.height, preview, label:document.querySelector('.code-image-dimensions').textContent };
  })()`);
  // Poll only the browser-owned download completion condition, bounded to five seconds.
  const downloadedPath = join(output, 'hello.js.png');
  const deadline = Date.now() + 5000;
  while (!existsSync(downloadedPath)) {
    if (Date.now() > deadline) throw new Error('PNG download did not complete');
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  const bytes = readFileSync(downloadedPath);
  assert.equal(bytes.subarray(1, 4).toString(), 'PNG');
  assert.equal(bytes.readUInt32BE(16), 1440);
  assert.equal(bytes.readUInt32BE(20), 964);
  assert.equal(png.label, '1440 × 964 px');

  await click('.code-image-export button:not(.code-image-primary)');
  await waitFor('document.querySelector(".code-image-heading").textContent.includes("Image copied")');
  const clipboard = await evaluate(`(async () => {
    const items = await navigator.clipboard.read();
    const blob = await items[0].getType('image/png');
    const bitmap = await createImageBitmap(blob);
    return {width: bitmap.width, height: bitmap.height};
  })()`, true);
  assert.deepEqual(clipboard, { width: 1440, height: 964 });

  // Every export scale uses the same composition and predictable physical dimensions.
  for (const scale of [1, 3]) {
    await select('Export scale', scale);
    await click('.code-image-export button:not(.code-image-primary)');
    await waitFor('document.querySelector(".code-image-heading").textContent.includes("Image copied")');
    assert.deepEqual(await evaluate(`(async () => {
      const items = await navigator.clipboard.read();
      const bitmap = await createImageBitmap(await items[0].getType('image/png'));
      return {width:bitmap.width,height:bitmap.height};
    })()`, true), { width: 720 * scale, height: 482 * scale });
  }
  await select('Export scale', 2);

  // Delayed encoding must not download an obsolete draft or update another tool.
  await evaluate(`(() => {
    const encode = HTMLCanvasElement.prototype.toBlob;
    const download = HTMLAnchorElement.prototype.click;
    window.__downloadAttempts = 0;
    window.__restoreExports = () => { HTMLCanvasElement.prototype.toBlob = encode; HTMLAnchorElement.prototype.click = download; };
    HTMLCanvasElement.prototype.toBlob = function (callback, type) { encode.call(this, blob => { window.__finishEncoding = () => callback(blob); }, type); };
    HTMLAnchorElement.prototype.click = function () { window.__downloadAttempts++; return download.call(this); };
  })()`);
  await click('.code-image-primary');
  await waitFor('typeof window.__finishEncoding === "function"');
  await edit('#code-image-source', 'const newer = true;');
  await evaluate('window.__finishEncoding(); delete window.__finishEncoding');
  assert.equal(await evaluate('window.__downloadAttempts'), 0);
  assert.equal(await evaluate('document.querySelector(".code-image-heading").textContent.includes("PNG downloaded")'), false);
  await click('.code-image-primary');
  await waitFor('typeof window.__finishEncoding === "function"');
  await evaluate('location.hash = "#tools/json"');
  await waitFor('document.querySelector("#tool-left")');
  await evaluate('window.__finishEncoding(); delete window.__finishEncoding');
  assert.equal(await evaluate('window.__downloadAttempts'), 0);
  await evaluate('window.__restoreExports(); delete window.__restoreExports; location.hash = "#tools/code-image"');
  await waitFor('document.querySelector("#code-image-source")');
  await click('.code-image-source-heading button:first-of-type');

  // Pointer hover and keyboard focus states stay visible, with a native open selector.
  await evaluate('document.querySelector(".code-image-primary").focus()');
  await command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  assert.equal(await evaluate('document.activeElement.matches(":focus-visible")'), true);
  await screenshot('keyboard-focus');

  // Denied clipboard permission must keep an immediately visible download fallback.
  await send('Browser.setPermission', { origin: base, permission: { name: 'clipboard-write' }, setting: 'denied' });
  await click('.code-image-export button:not(.code-image-primary)');
  await waitFor('document.querySelector(".code-image-heading").textContent.includes("Use Download PNG instead")');
  assert.equal(await evaluate('document.querySelector(".code-image-primary").disabled'), false);

  // Transparent background, wrapping, language/theme changes and Unicode stay renderable.
  await settings('background');
  await click('[aria-label="Transparent background"]');
  await closeSettings();
  assert.equal(await evaluate('document.querySelector("canvas").getContext("2d").getImageData(0,0,1,1).data[3]'), 0);
  const source = '<script>globalThis.shouldNeverRun = true</script>\nconst text = "Tiếng Việt 👩‍💻 你好";\n' + 'x'.repeat(600);
  await edit('#code-image-source', source);
  for (const language of ['python', 'xml', 'json', 'text', 'javascript']) await select('Language', language);
  for (const theme of ['dracula', 'monokai', 'paper']) await select('Theme', theme);
  await select('Canvas width', 560);
  await select('Font size', 20);
  await settings('options');
  await evaluate('[...document.querySelectorAll(".code-image-toggles label")].find(el=>el.textContent==="Line numbers").click()');
  await closeSettings();
  assert.equal(await evaluate('globalThis.shouldNeverRun'), undefined);
  assert.ok(await evaluate('document.querySelector("canvas").height') > 700);
  await screenshot('wrapped-unicode-transparent');
  const withHeader = await evaluate('document.querySelector("canvas").height');
  await settings('options');
  await evaluate('[...document.querySelectorAll(".code-image-toggles label")].find(el=>el.textContent==="Window header").click()');
  await closeSettings();
  assert.equal(await evaluate('document.querySelector("canvas").height'), withHeader - 40);

  // Drafts survive sibling Tools navigation in both directions.
  await evaluate('location.hash = "#tools/json"');
  await waitFor('document.querySelector("#tool-left")');
  await edit('#tool-left', '{"kept":true}');
  await evaluate('location.hash = "#tools/code-image"');
  await waitFor('document.querySelector("#code-image-source")');
  assert.equal(await evaluate('document.querySelector("#code-image-source").value'), source);
  await evaluate('location.hash = "#tools/json"');
  await waitFor('document.querySelector("#tool-left")');
  assert.equal(await evaluate('document.querySelector("#tool-left").value'), '{"kept":true}');
  await evaluate('history.back()');
  await waitFor('document.querySelector("#code-image-source")');

  // Empty, too many lines and too large at the chosen scale have useful recovery.
  await edit('#code-image-source', '');
  assert.equal(await evaluate('document.querySelector(".code-image-primary").disabled'), true);
  assert.equal(await evaluate('document.querySelector("canvas").hidden'), false);
  assert.equal(await evaluate('document.querySelector("#code-image-source").getBoundingClientRect().height > 0'), true, 'Empty preview stays editable');
  await screenshot('empty');
  await edit('#code-image-source', Array(401).fill('x').join('\n'));
  await waitFor('document.querySelector(".code-image-heading").textContent.includes("400 lines")');
  await edit('#code-image-source', Array(240).fill('const x = 1;').join('\n'));
  await select('Export scale', 3);
  await waitFor('document.querySelector(".code-image-heading").textContent.includes("too large")');
  assert.equal(await evaluate('document.querySelector(".code-image-primary").disabled'), true);
  await select('Export scale', 1);
  assert.equal(await evaluate('document.querySelector(".code-image-primary").disabled'), false);

  // Reset affects styling only, and the global search discovers the new tool.
  await reset();
  assert.equal(await evaluate('document.querySelector("#code-image-source").value.split("\\n").length'), 240);
  await click('.code-image-source-heading button:first-of-type');
  await click('[aria-label="Search portfolio"]');
  await waitFor('document.querySelector(".search-dialog[open] input")');
  await edit('.search-dialog input', 'carbon');
  await waitFor('[...document.querySelectorAll(".search-results button")].some(el=>el.textContent.includes("Code to Image"))');
  await evaluate('[...document.querySelectorAll(".search-results button")].find(el=>el.textContent.includes("Code to Image")).click()');
  assert.equal(await evaluate('location.hash'), '#tools/code-image');

  await open('/chat/#tools/code-image');
  assert.equal(await evaluate('document.title'), 'Code to Image · Portfolio');
  assert.deepEqual(errors, [], 'No uncaught browser errors');
  console.log('PASS: all controls inside Preview; direct title edit and Escape rollback; left-click background/code inspectors and custom gradients; inline code typing and native undo; all eight background handles; mouse and mobile touch resizing; Escape cancellation and keyboard increments; 10 viewport/theme layouts; 44px controls and keyboard focus; PNG download and clipboard dimensions at 1×/2×/3×; clipboard denial; stale export cancellation on edit/navigation; transparency; literal markup/Unicode/wrapping; language/theme settings; sibling drafts and history; input/export limits and empty-editor recovery; reset; search; both production entry pages.');
  await send('Browser.close');
} finally {
  socket?.close();
  if (browser.exitCode === null) browser.kill();
  try { rmSync(profile, { recursive: true, force: true }); } catch { /* Browser shutdown may still hold its temporary profile. */ }
}
