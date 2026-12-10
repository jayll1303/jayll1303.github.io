// Production integration: node browser-check.mjs <artifact-directory> [base-url]
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const output = resolve(process.argv[2]);
const base = process.argv[3] || 'http://127.0.0.1:5011';
mkdirSync(output, { recursive: true });
const profile = mkdtempSync(join(output, 'browser-profile-'));
const browser = spawn(process.env.CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', [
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
    const timeout = setTimeout(() => { pending.delete(id); reject(new Error(method + ' timed out')); }, 20000);
    pending.set(id, { resolve, reject, timeout });
    socket.send(JSON.stringify({ id, method, params, sessionId }));
  });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const command = (method, params) => send(method, params, sessionId);
  const evaluate = async expression => {
    const result = await command('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
    return result.result.value;
  };
  const waitFor = expression => evaluate(`new Promise((resolve, reject) => {
    const deadline = Date.now() + 12000;
    const interval = setInterval(() => {
      if (${expression}) { clearInterval(interval); resolve(true); }
      else if (Date.now() > deadline) { clearInterval(interval); reject('Condition timed out: ' + ${JSON.stringify(expression)}); }
    }, 30);
  })`);
  let touchMode = false;
  const pointClick = async point => {
    if (touchMode) {
      await command('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...point, id: 0 }] });
      await command('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else {
      await command('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', clickCount: 1, ...point });
      await command('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', clickCount: 1, ...point });
    }
  };
  const viewport = async (width, height, touch = width < 761) => {
    touchMode = touch;
    await command('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: touch });
    await command('Emulation.setTouchEmulationEnabled', { enabled: touch });
    await evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))');
  };
  const click = async (selector, block = 'center') => {
    const point = await evaluate(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      el.scrollIntoView({block:${JSON.stringify(block)}});
      const r = el.getBoundingClientRect();
      for (const fy of [.5,.9,.1]) for (const fx of [.5,.9,.1]) {
        const point = {x:r.x+r.width*fx,y:r.y+r.height*fy};
        if (el.contains(document.elementFromPoint(point.x,point.y))) return point;
      }
      throw new Error('No unobscured click point: ' + ${JSON.stringify(selector)} + ' at ' + innerWidth + 'px; center hits ' + document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.outerHTML.slice(0,160));
    })()`);
    await pointClick(point);
  };
  const edit = (selector, value) => evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    Object.getOwnPropertyDescriptor(el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(value)});
    el.dispatchEvent(new Event('input', {bubbles:true}));
  })()`);
  const closeSettings = async () => {
    await evaluate('document.querySelector("#markdown-image-inspector:popover-open")?.hidePopover()');
    await waitFor('!document.querySelector("#markdown-image-inspector:popover-open")');
  };
  const settings = async kind => {
    const title = {background:'Background',text:'Text style',options:'Options',size:'Canvas size'}[kind];
    if (await evaluate(`document.querySelector('#markdown-image-inspector:popover-open h3')?.textContent === ${JSON.stringify(title)}`)) return;
    await closeSettings();
    await click(`.markdown-output-panel button[data-panel="${kind}"]`);
    await waitFor(`document.querySelector('#markdown-image-inspector:popover-open h3')?.textContent === ${JSON.stringify(title)}`);
  };
  const toggleShadow = async () => {
    await settings('options');
    await click('.markdown-shadow input');
    await closeSettings();
  };
  const select = async (label, value) => {
    await settings(({Background:'background',Theme:'text','Font size':'text','Image scale':'options',Width:'size',Padding:'background'})[label]);
    if (label === 'Background') await click(`[aria-label="${value.charAt(0).toUpperCase() + value.slice(1)} background"]`);
    else if (label === 'Theme') await click(`.markdown-themes [data-theme="${value}"]`);
    else await evaluate(`(() => {
      const el = [...document.querySelectorAll('#markdown-image-inspector label')].find(el => el.textContent.startsWith(${JSON.stringify(label)})).querySelector('select');
      el.value = ${JSON.stringify(String(value))}; el.dispatchEvent(new Event('change', {bubbles:true}));
    })()`);
    await closeSettings();
  };
  const clickRegion = async kind => {
    await closeSettings();
    const point = await evaluate(`(() => {
      const surface=document.querySelector('.markdown-export-surface');
      surface.scrollIntoView({block:'center'});
      const scale=surface.getBoundingClientRect().width/surface.offsetWidth;
      const r=${kind === 'background' ? 'surface' : 'surface.firstElementChild'}.getBoundingClientRect();
      return {x:r.x+8*scale,y:r.y+8*scale};
    })()`);
    await pointClick(point);
    await waitFor('document.querySelector("#markdown-image-inspector:popover-open")');
  };
  const escape = async () => {
    await command('Input.dispatchKeyEvent', {type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
    await command('Input.dispatchKeyEvent', {type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  };
  const download = async format => {
    if (!await evaluate('document.querySelector(".markdown-download-options").matches(":popover-open")')) await click('.markdown-download-trigger');
    await waitFor('document.querySelector(".markdown-download-options").matches(":popover-open")');
    await click(`[aria-label="Download ${format}"]`);
    await waitFor('!document.querySelector(".markdown-download-options").matches(":popover-open")');
  };
  const shot = async name => {
    const result = await command('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(output, name + '.png'), Buffer.from(result.data, 'base64'));
  };
  const open = async path => {
    await command('Page.navigate', { url: base + path });
    await waitFor('document.querySelector("#markdown-source")');
  };
  const status = text => waitFor(`document.querySelector('.markdown-feedback').textContent.includes(${JSON.stringify(text)}) || document.querySelector('.markdown-source-error')?.textContent.includes(${JSON.stringify(text)})`);

  await command('Page.enable');
  await command('Runtime.enable');
  await command('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await viewport(1440, 1000);
  await open('/#tools/markdown-preview');
  await waitFor('document.activeElement === document.querySelector("#markdown-source")');
  await command('Input.insertText', {text:'Ready to paste'});
  assert.equal(await evaluate('document.querySelector("#markdown-source").value'),'Ready to paste','desktop entry focuses source without a click');
  await click('.markdown-source-actions button');
  assert.equal(await evaluate('[...document.querySelectorAll(".markdown-export-actions button")].every(b => b.disabled)'), true);
  assert.equal(await evaluate('document.querySelector(".markdown-customize")'),null,'no separate Customize disclosure');
  assert.equal(await evaluate('[...document.querySelectorAll(".markdown-preview-page select")].every(el=>!el.checkVisibility())'),true,'default flow has no style choices');

  // Capture downloads in memory; no native save dialog and no filesystem polling.
  await evaluate(`window.exports = []; window.originalClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
      if (!this.download) return window.originalClick.call(this);
      const item = {name:this.download}; window.exports.push(item);
      item.ready = fetch(this.href).then(r => r.blob()).then(async blob => {
        item.blob = blob; item.bytes = [...new Uint8Array(await blob.arrayBuffer())];
        if (blob.type === 'image/png') { const img = await createImageBitmap(blob); item.width = img.width; item.height = img.height; img.close(); }
        item.done = true;
      });
    };`);
  const table = '# Bảng tiến độ\n\n| Tên | Nội dung | Kết quả |\n|:---|:---:|---:|\n| **Tiếng Việt** | Xin chào 👩‍💻 | 42 |\n| Dòng 2 | Một<br>hai | 99 |';
  await edit('#markdown-source', table);
  await waitFor('document.querySelectorAll(".markdown-export-card td").length === 6');
  await clickRegion('background');
  assert.equal(await evaluate('document.querySelector("#markdown-image-inspector h3").textContent'),'Background','clicking the image background opens its inspector');
  await escape();
  await waitFor('!document.querySelector("#markdown-image-inspector:popover-open")');
  assert.equal(await evaluate('document.activeElement.dataset.panel'),'background','direct background styling has a keyboard focus return');
  await clickRegion('text');
  assert.equal(await evaluate('document.querySelector("#markdown-image-inspector h3").textContent'),'Text style','card edge opens its inspector');
  await click('[aria-label="Close settings"]');
  await waitFor('!document.querySelector("#markdown-image-inspector")');
  assert.equal(await evaluate('document.activeElement.dataset.panel'),'text','Close restores the card toolbar alternative');
  await clickRegion('text');
  await click('.markdown-preview-toolbar [data-panel=text]');
  await waitFor('!document.querySelector("#markdown-image-inspector:popover-open")');
  await click('.markdown-export-card td');
  assert.equal(await evaluate('document.querySelector("#markdown-image-inspector")'),null,'table content stays selectable without opening settings');
  await settings('background');
  await click('.markdown-preview-toolbar [data-panel=text]');
  await waitFor('document.querySelector("#markdown-image-inspector h3")?.textContent === "Text style"');
  await closeSettings();
  for (const kind of ['background','text','options','size']) {
    await evaluate(`document.querySelector('button[data-panel="${kind}"]').focus()`);
    await command('Input.dispatchKeyEvent', {type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,text:'\r',unmodifiedText:'\r'});
    await command('Input.dispatchKeyEvent', {type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
    await waitFor('document.querySelector("#markdown-image-inspector:popover-open")');
    assert.equal(await evaluate('document.activeElement.getAttribute("aria-label")'),'Close settings','keyboard entry focuses the inspector');
    await command('Input.dispatchKeyEvent', {type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
    await command('Input.dispatchKeyEvent', {type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
    assert.equal(await evaluate('document.activeElement.closest("#markdown-image-inspector") !== null'),true,'Tab reaches a style control');
    assert.equal(await evaluate('getComputedStyle(document.activeElement).outlineStyle'),'solid','keyboard focus is visible');
    await escape();
    await waitFor('!document.querySelector("#markdown-image-inspector")');
    assert.equal(await evaluate('document.activeElement.dataset.panel'),kind,'Escape restores the matching toolbar trigger');
  }
  await settings('background');
  await click('#markdown-source');
  await waitFor('!document.querySelector("#markdown-image-inspector")');
  assert.equal(await evaluate('document.activeElement.id'),'markdown-source','light dismissal preserves the clicked editor focus');
  assert.equal(await evaluate('getComputedStyle(document.querySelectorAll("td")[1]).textAlign'), 'center');
  assert.equal(await evaluate('getComputedStyle(document.querySelectorAll("td")[2]).textAlign'), 'right');
  await click('.markdown-download-trigger');
  await waitFor('document.querySelector(".markdown-download-options").matches(":popover-open")');
  await waitFor(`document.activeElement === document.querySelector('[aria-label="Download PNG"]')`);
  await escape();
  await waitFor('!document.querySelector(".markdown-download-options").matches(":popover-open")');
  assert.equal(await evaluate('document.activeElement === document.querySelector(".markdown-download-trigger")'),true,'Escape restores Download focus');
  await click('.markdown-download-trigger');
  await click('#markdown-source');
  await waitFor('!document.querySelector(".markdown-download-options").matches(":popover-open")');
  await download('PNG');
  await status('PNG downloaded.');
  await waitFor('window.exports.at(-1)?.done');
  let image = await evaluate('({name:exports.at(-1).name, signature:exports.at(-1).bytes.slice(0,8), width:exports.at(-1).width,height:exports.at(-1).height})');
  assert.deepEqual(image.signature, [137,80,78,71,13,10,26,10]);
  assert.equal(image.width, 1720);
  const dimensions = await evaluate('({width:document.querySelector(".markdown-export-surface").offsetWidth,height:document.querySelector(".markdown-export-surface").offsetHeight})');
  assert.equal(image.height, dimensions.height * 2);
  await evaluate('window.shadowImage = exports.at(-1).blob');
  writeFileSync(join(output, 'table.png'), Buffer.from(await evaluate('exports.at(-1).bytes')));
  await toggleShadow();
  await download('PNG');
  await status('PNG downloaded.');
  await waitFor('exports.at(-1).done');
  assert.equal(await evaluate(`(async()=>{
    const sample = async blob => { const bmp=await createImageBitmap(blob); const c=document.createElement('canvas'); c.width=bmp.width;c.height=bmp.height; const ctx=c.getContext('2d');ctx.drawImage(bmp,0,0);bmp.close();return [...ctx.getImageData(c.width/2,c.height-78,1,1).data]; };
    const on=await sample(shadowImage),off=await sample(exports.at(-1).blob); return on[0]+on[1]+on[2]<off[0]+off[1]+off[2];
  })()`),true,'shadow is present in exported pixels');
  await toggleShadow();
  await shot('desktop-dark');

  // Check the PNG promise payload without writing to the system clipboard.
  await evaluate(`window.clipboardWrite = navigator.clipboard.write.bind(navigator.clipboard);
    navigator.clipboard.write = async items => {
      const blob = await items[0].getType('image/png');
      window.clipboardImage = [...new Uint8Array(await blob.arrayBuffer())];
    };`);
  await click('[aria-label="Copy image"]');
  await status('Image copied');
  assert.equal(await evaluate('document.querySelector(".markdown-primary-action").textContent'),'Copied','copy feedback appears on the action');
  assert.deepEqual(await evaluate('clipboardImage.slice(0,8)'), [137,80,78,71,13,10,26,10]);
  assert.equal(await evaluate('document.querySelector(".markdown-feedback").offsetHeight'),0,'successful copy does not shift the preview');
  await waitFor('document.querySelector(".markdown-primary-action").textContent === "Copy image"');
  await evaluate('navigator.clipboard.write = async () => { throw new DOMException("Denied", "NotAllowedError"); }');
  await click('[aria-label="Copy image"]');
  await status('Use Download PNG instead.');
  assert.equal(await evaluate(`document.querySelector('[aria-label="Download PNG instead"]').disabled`), false,'denied clipboard exposes direct recovery');
  await click('[aria-label="Download PNG instead"]');
  await status('PNG downloaded.');

  await download('PDF');
  await status('PDF downloaded.');
  await waitFor('exports.at(-1).done');
  const pdf = Buffer.from(await evaluate('exports.at(-1).bytes'));
  assert.equal(pdf.subarray(0,5).toString(), '%PDF-');
  assert.match(pdf.toString('latin1'), /\/Subtype \/Image/);
  const mediaBox = pdf.toString('latin1').match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/);
  assert.ok(mediaBox);
  assert.ok(Math.abs(Number(mediaBox[1]) - dimensions.width * .75) < .1);
  assert.ok(Math.abs(Number(mediaBox[2]) - dimensions.height * .75) < .1);
  writeFileSync(join(output,'table.pdf'),pdf);

  // Safety: no raw resource nodes, scripts, handlers or active javascript URLs.
  await edit('#markdown-source', '<img src="https://example.com/track" onerror="window.hacked=1">\n\n[bad](javascript:alert(1))\n\n![photo](https://example.com/photo.png)\n\n<script>window.hacked=1</script>');
  await waitFor('document.querySelector(".markdown-export-card").textContent.includes("window.hacked")');
  assert.equal(await evaluate('document.querySelectorAll(".markdown-export-card img,.markdown-export-card script,.markdown-export-card [onerror],.markdown-export-card a[href^=javascript]").length'), 0);
  assert.equal(await evaluate('window.hacked === undefined'), true);

  await edit('#markdown-source', '## Notes\n\n> A quote\n\n- [x] Done\n- [ ] Next\n\n```js\nconst text = "<&>";\n```\n\n**bold** and ~~deleted~~');
  await waitFor('document.querySelectorAll(".markdown-export-card input[type=checkbox]").length === 2');
  assert.equal(await evaluate('document.querySelector(".markdown-export-card pre code").textContent.includes("<&>")'), true);
  await download('PNG');
  await status('PNG downloaded.');

  // 50k input, 1500 lines and final canvas limits fail without truncating input.
  await edit('#markdown-source', 'x'.repeat(50001));
  await status('50,000');
  assert.equal(await evaluate('document.querySelector("#markdown-source").value.length'), 50001);
  assert.equal(await evaluate(`document.querySelector('[aria-label="Copy image"]').disabled`), true);
  await edit('#markdown-source', '\n'.repeat(1500));
  await status('1,500');
  const tall = '| Item | Value |\n|---|---|\n' + Array.from({length:700},(_,i)=>`| Row ${i} | ${i} |`).join('\n');
  await edit('#markdown-source', tall);
  await status('too large');
  assert.equal(await evaluate(`document.querySelector('[aria-label="Download PDF"]').disabled`), true);

  // Full long-table export includes bottom rows and does not depend on stage scrolling.
  const longTable = '| Item | Value |\n|---|---|\n' + Array.from({length:45},(_,i)=>`| Row ${i} | ${i} |`).join('\n');
  await edit('#markdown-source', longTable);
  await select('Image scale', '1');
  await download('PNG');
  await status('PNG downloaded.');
  await waitFor('exports.at(-1).done');
  assert.equal(await evaluate('exports.at(-1).height > document.querySelector(".markdown-preview-stage").clientHeight'), true);
  assert.equal(await evaluate('document.querySelectorAll(".markdown-export-card tbody tr").length'), 45);

  await edit('#markdown-source', table);
  await select('Image scale', '2');
  await closeSettings();
  for (const theme of ['dark','light']) {
    await evaluate(`window.PortfolioAppearance.setPreference(${JSON.stringify(theme)})`);
    for (const [width,height] of [[320,740],[375,812],[768,1024],[1024,900],[1440,1000]]) {
      await viewport(width, height);
      await evaluate('document.querySelector(".catalog-scroll").scrollTop=0');
      await waitFor('document.querySelector(".markdown-preview-frame").offsetWidth <= document.querySelector(".markdown-preview-stage").clientWidth');
      assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'),true,`document overflow: ${theme} ${width}`);
      assert.equal(await evaluate('document.querySelector(".catalog-scroll").scrollWidth <= document.querySelector(".catalog-scroll").clientWidth'),true,`content overflow: ${theme} ${width}`);
      assert.equal(await evaluate('document.querySelector(".markdown-export-surface").offsetWidth'),860,'viewport does not change export width');
      assert.equal(await evaluate('document.querySelector(".markdown-export-surface").offsetHeight'),dimensions.height,'viewport does not change export layout');
      if (width < 761) {
        assert.equal(await evaluate('[...document.querySelectorAll(".markdown-preview-page button,.markdown-preview-page select")].filter(el=>el.checkVisibility()).every(el=>el.getBoundingClientRect().height>=43.9)'),true,'44px touch controls');
        assert.equal(await evaluate('document.querySelector(".markdown-primary-action").getBoundingClientRect().bottom <= innerHeight'),true,'Copy is visible without scrolling');
        assert.equal(await evaluate('document.querySelector(".markdown-preview-frame").getBoundingClientRect().bottom <= innerHeight'),true,'short table preview is visible without scrolling');
      }
      await click('.markdown-download-trigger');
      await waitFor('document.querySelector(".markdown-download-options").matches(":popover-open")');
      assert.equal(await evaluate('(() => { const p=document.querySelector(".markdown-download-options"),r=p.getBoundingClientRect(); return r.left>=0 && r.top>=0 && r.right<=innerWidth && r.bottom<=innerHeight && p.scrollWidth<=p.clientWidth; })()'),true,'download choices fit viewport');
      await escape();
      await evaluate('document.querySelector(".markdown-output-panel").scrollIntoView({block:"start"})');
      await shot(`${theme}-${width}`);
      for (const kind of ['background','text','options','size']) {
        await settings(kind);
        assert.equal(await evaluate('(() => { const p=document.querySelector("#markdown-image-inspector"),r=p.getBoundingClientRect(); return r.left>=0 && r.top>=0 && r.right<=innerWidth && r.bottom<=innerHeight && p.scrollWidth<=p.clientWidth; })()'),true,`${theme} ${width} ${kind} inspector fits`);
        assert.equal(await evaluate('[...document.querySelectorAll("#markdown-image-inspector button,#markdown-image-inspector select,.markdown-shadow")].every(el=>el.getBoundingClientRect().height>=43.9)'),true,'settings controls remain accessible');
        if ([320,1440].includes(width)) await shot(`${theme}-${width}-${kind}`);
        await closeSettings();
      }
    }
  }

  for (const [width,height] of [[667,375],[812,375]]) {
    await viewport(width, height, true);
    await evaluate('document.querySelector(".markdown-output-panel").scrollIntoView({block:"start"})');
    await click('.markdown-download-trigger');
    await waitFor('document.querySelector(".markdown-download-options").matches(":popover-open")');
    assert.equal(await evaluate('(() => { const r=document.querySelector(".markdown-download-options").getBoundingClientRect(); return r.left>=0 && r.top>=0 && r.right<=innerWidth && r.bottom<=innerHeight; })()'),true,'landscape download remains inside viewport');
    await shot(`landscape-${width}`);
    await escape();
    for (const kind of ['background','text','options','size']) {
      await settings(kind);
      assert.equal(await evaluate('(() => { const r=document.querySelector("#markdown-image-inspector").getBoundingClientRect(); return r.left>=0 && r.top>=0 && r.right<=innerWidth && r.bottom<=innerHeight; })()'),true,'landscape style inspector stays in viewport');
      await closeSettings();
    }
  }

  // Actual touch events exercise native light dismissal before the synthetic click.
  for (const width of [320,375]) {
    await viewport(width, 812, true);
    for (const kind of ['background','text']) {
      await clickRegion(kind);
      assert.equal(await evaluate('document.activeElement.getAttribute("aria-label")'),'Close settings','a tap focuses a non-editable control without opening the keyboard');
      await click(`.markdown-preview-toolbar [data-panel=${kind}]`);
      await waitFor('!document.querySelector("#markdown-image-inspector")');
      await clickRegion(kind);
      await click('[aria-label="Close settings"]');
      await waitFor('!document.querySelector("#markdown-image-inspector")');
      assert.equal(await evaluate('document.activeElement.dataset.panel'),kind,'touch Close restores the matching toolbar alternative');
      assert.equal(await evaluate('(() => { const r=document.activeElement.getBoundingClientRect(); return r.top>=0 && r.bottom<=visualViewport.height; })()'),true,'returned mobile focus stays visible');
    }
    await click('.markdown-export-card td');
    assert.equal(await evaluate('document.querySelector("#markdown-image-inspector")'),null,'tapping table content does not open style controls');
    await settings('background');
    await click('.markdown-preview-toolbar [data-panel=text]');
    await waitFor('document.querySelector("#markdown-image-inspector h3")?.textContent === "Text style"');
    await click('.markdown-download-trigger');
    await waitFor('!document.querySelector("#markdown-image-inspector") && document.querySelector(".markdown-download-options:popover-open")');
    await escape();
    await waitFor('!document.querySelector(".markdown-download-options:popover-open")');
    assert.equal(await evaluate('document.activeElement.classList.contains("markdown-download-trigger")'),true,'switching to Download preserves its focus return');
  }
  await settings('background');
  await viewport(320,260,true);
  await waitFor('document.querySelector("#markdown-image-inspector").getBoundingClientRect().bottom <= visualViewport.height');
  assert.equal(await evaluate('(() => { const p=document.querySelector("#markdown-image-inspector"); return p.scrollHeight>p.clientHeight && p.scrollWidth<=p.clientWidth; })()'),true,'short visual viewport scrolls the inspector internally');
  await evaluate('document.querySelector("#markdown-image-inspector").scrollTop=80');
  await viewport(375,812,true);
  await closeSettings();

  await select('Background', 'transparent');
  await toggleShadow();
  await download('PNG');
  await status('PNG downloaded.');
  await waitFor('exports.at(-1).done');
  assert.equal(await evaluate(`(async()=>{const bmp=await createImageBitmap(exports.at(-1).blob); const c=document.createElement('canvas');c.width=bmp.width;c.height=bmp.height;const ctx=c.getContext('2d');ctx.drawImage(bmp,0,0);return ctx.getImageData(0,0,1,1).data[3]})()`),0,'transparent corner alpha');
  await select('Background', 'ocean');
  await select('Theme', 'midnight');
  await download('PNG');
  await status('PNG downloaded.');
  await waitFor('exports.at(-1).done');
  writeFileSync(join(output,'midnight.png'),Buffer.from(await evaluate('exports.at(-1).bytes')));

  // The shared inspector must keep Code to Image's existing trigger contracts.
  for (const [width,height] of [[1440,900],[375,812]]) {
    await viewport(width,height);
    await evaluate('location.hash="tools/code-image"');
    await waitFor('document.querySelector("#code-image-source")');
    for (const kind of ['background','code','options','size']) {
      await click(`.code-image-preview-panel button[data-panel="${kind}"]`);
      await waitFor('document.querySelector("#code-image-inspector:popover-open")');
      assert.equal(await evaluate('document.activeElement.getAttribute("aria-label")'),'Close settings');
      assert.equal(await evaluate('(() => { const r=document.querySelector("#code-image-inspector").getBoundingClientRect(); return r.left>=0 && r.top>=0 && r.right<=innerWidth && r.bottom<=innerHeight; })()'),true,'shared Code to Image inspector fits');
      await escape();
      await waitFor('!document.querySelector("#code-image-inspector")');
      assert.equal(await evaluate('document.activeElement.dataset.panel'),kind,'shared Code to Image restores its trigger');
    }
    if (width > 760) {
      await click('.code-image-toolbar [data-panel=background]');
      await waitFor('document.querySelector("#code-image-inspector:popover-open")');
      await click('#code-image-source', 'end');
      await waitFor('!document.querySelector("#code-image-inspector")');
      assert.equal(await evaluate('document.activeElement.id'),'code-image-source','shared inspector preserves outside editor focus');
    }
  }

  // Sibling navigation, browser history, search and both production entry pages.
  await evaluate('location.hash="tools/json"');
  await waitFor('document.querySelector("#tool-left")');
  await edit('#tool-left','{"hello":42}');
  await evaluate('location.hash="tools/markdown-preview"');
  await waitFor('document.querySelector("#markdown-source")');
  assert.equal(await evaluate('document.querySelector("#markdown-source").value'),table);
  await evaluate('history.back()');
  await waitFor('document.querySelector("#tool-left")');
  assert.equal(await evaluate('document.querySelector("#tool-left").value'),'{"hello":42}');
  await evaluate('history.forward()');
  await waitFor('document.querySelector("#markdown-source")');
  await viewport(1440, 1000);
  await click('[aria-label="Search portfolio"]');
  await waitFor('document.querySelector(".search-dialog[open]")');
  await edit('.search-head input','markdown');
  await waitFor('document.querySelector(".search-results").textContent.includes("Markdown Preview")');
  await click('.search-results button:not(.ask-model-result)');
  await waitFor('!document.querySelector(".search-dialog[open]")');
  await waitFor('document.activeElement === document.querySelector("#markdown-source")');
  await command('Emulation.setEmulatedMedia', {features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
  await evaluate('location.hash="tools/json"');
  await waitFor('document.querySelector("#tool-left")');
  await click('[aria-label="Search portfolio"]');
  await waitFor('document.querySelector(".search-dialog[open]")');
  await edit('.search-head input','markdown');
  await click('.search-results button:not(.ask-model-result)');
  await waitFor('!document.querySelector(".search-dialog[open]")');
  await waitFor('document.activeElement === document.querySelector("#markdown-source")');
  await viewport(375, 812, true);
  await open('/chat/#tools/markdown-preview');
  assert.equal(await evaluate('document.querySelector("#markdown-source").value'),'');
  assert.equal(await evaluate('document.activeElement === document.querySelector("#markdown-source")'),false,'mobile waits for a tap');
  await click('.markdown-source-actions button');
  await waitFor('document.querySelector(".markdown-export-card table")');
  assert.equal(errors.length,0,JSON.stringify(errors));
  console.log('PASS: direct background/card styling, shared contextual inspectors and keyboard/toggle/switch/viewport behavior, no Customize, desktop/search focus and mobile no-autofocus, Download/Copy feedback/recovery, PNG/PDF/Unicode/safety/limits, 10 responsive layouts, drafts/navigation and both entry pages.');
  console.log('Evidence: '+output);
} finally {
  socket?.close();
  browser.kill();
}
