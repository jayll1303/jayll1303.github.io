import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { backgroundPadding, imageBackground, MAX_BACKGROUND_PADDING, resizeBackground, canvasPng, codeIssue, imageFilename, imageSizeIssue, renderCodeImage } from './code-image';
import { backgrounds, codeExample, defaultImageOptions, languages, MAX_CODE_LENGTH, themes } from './code-image-presets';
import CodeImagePopover from './code-image-popover';
import './code-image-page.css';

const resizeHandles = [['nw', 'top left'], ['n', 'top'], ['ne', 'top right'], ['e', 'right'], ['se', 'bottom right'], ['s', 'bottom'], ['sw', 'bottom left'], ['w', 'left']];

function ExportIcon({ copy = false }) {
  return <svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.6' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>{copy ? <><rect x='8' y='8' width='12' height='12' rx='2'/><path d='M16 8V4H4v12h4'/></> : <><path d='M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4'/></>}</svg>;
}

function SettingsIcon() {
  return <svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.6' strokeLinecap='round' aria-hidden='true'><path d='M4 7h7m4 0h5M4 17h3m4 0h9'/><circle cx='13' cy='7' r='2'/><circle cx='9' cy='17' r='2'/></svg>;
}

export default function CodeImagePage({ draft, onChange }) {
  const { code, options } = draft;
  const canvasRef = useRef(null);
  const editorRef = useRef(null);
  const titleRef = useRef(null);
  const request = useRef(0);
  const stageRef = useRef(null);
  const dragRef = useRef(null);
  const titleOriginal = useRef('');
  const pointerPanel = useRef(null);
  const [panel, setPanel] = useState(null);
  const [stageWidth, setStageWidth] = useState(0);
  const [dragScale, setDragScale] = useState(null);
  const [editing, setEditing] = useState('');
  const [dimensions, setDimensions] = useState(null);
  const [renderError, setRenderError] = useState('');
  const [notice, setNotice] = useState({ text: '', error: false });
  const [busy, setBusy] = useState('');
  const inputIssue = codeIssue(code);
  const exportIssue = dimensions ? imageSizeIssue(dimensions.width, dimensions.height, options.scale) : '';
  const issue = inputIssue || renderError || exportIssue;
  const padding = backgroundPadding(options);
  const theme = themes[options.theme] || themes.midnight;
  const background = imageBackground(options);
  const fitScale = dimensions && stageWidth ? Math.min(1, stageWidth / dimensions.width) : 1;
  const previewScale = dragScale ?? (editing && stageWidth < 420 ? Math.max(fitScale, 0.85) : fitScale);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    const observer = new ResizeObserver(() => {
      const style = getComputedStyle(stage);
      setStageWidth(Math.max(1, stage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)));
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  useEffect(() => () => { request.current += 1; }, []);
  useLayoutEffect(() => {
    if (!editing || stageWidth >= 420) return;
    const frame = requestAnimationFrame(() => {
      (editing === 'title' ? titleRef.current : editorRef.current)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
    return () => cancelAnimationFrame(frame);
  }, [editing, previewScale, stageWidth]);
  useLayoutEffect(() => {
    request.current += 1;
    setNotice({ text: '', error: false });
    setBusy('');
    if (inputIssue && code.trim()) { setRenderError(''); return; }
    try {
      const result = renderCodeImage(canvasRef.current, code, options, 1, { allowEmpty: true });
      const previewScale = Math.min(window.devicePixelRatio || 1, 2);
      if (previewScale > 1 && !imageSizeIssue(result.width, result.height, previewScale)) renderCodeImage(canvasRef.current, code, options, previewScale, { allowEmpty: true });
      setDimensions(result);
      setRenderError('');
    } catch (error) {
      setRenderError(error.message);
    }
  }, [code, options, inputIssue]);

  function setting(key, value) {
    onChange(previous => ({ ...previous, options: { ...previous.options, [key]: value,
      ...(key === 'width' ? { paddingX: Math.min(backgroundPadding(previous.options).x, Math.floor((value - 240) / 2)) } : {})
    } }));
  }
  function setCode(value) { onChange(previous => ({ ...previous, code: value })); }
  function openPanel(kind, event) {
    const opener = event.currentTarget;
    const rect = opener.getBoundingClientRect();
    const x = event.detail ? event.clientX + 8 : rect.left;
    const y = event.detail ? event.clientY + 8 : rect.bottom + 8;
    const wasOpen = event.detail > 0 && pointerPanel.current === kind;
    pointerPanel.current = null;
    const isOpen = Boolean(document.querySelector('#code-image-inspector:popover-open'));
    setPanel(previous => wasOpen || previous?.kind === kind && isOpen ? null : {
      kind, opener, x, y
    });
  }
  function customColor(index, value) {
    onChange(previous => {
      const colors = [...(imageBackground(previous.options).colors || backgrounds[0].colors)];
      colors[index] = value;
      return { ...previous, options: { ...previous.options, background: 'custom', backgroundColors: colors } };
    });
  }
  function setPadding(axis, value) {
    if (value === '') return;
    const next = Math.max(0, Math.min(MAX_BACKGROUND_PADDING, Math.round(Number(value))));
    if (!Number.isFinite(next)) return;
    onChange(previous => {
      const current = backgroundPadding(previous.options);
      return { ...previous, options: resizeBackground(previous.options, axis === 'x' ? 'e' : 's', next - current.x, next - current.y) };
    });
  }
  function startResize(event, direction) {
    if (event.button !== 0 || !dimensions || dragRef.current) return;
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { pointerId: event.pointerId, direction, x: event.clientX, y: event.clientY, scale: previewScale, options };
    setDragScale(previewScale);
  }
  function moveResize(event) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    onChange(previous => ({ ...previous, options: resizeBackground(drag.options, drag.direction, (event.clientX - drag.x) / drag.scale, (event.clientY - drag.y) / drag.scale) }));
  }
  function endResize(event) {
    if (!dragRef.current || dragRef.current.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setDragScale(null);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }
  function resizeKey(event, direction) {
    if (event.key === 'Escape' && dragRef.current) {
      const original = dragRef.current.options;
      dragRef.current = null;
      setDragScale(null);
      onChange(previous => ({ ...previous, options: original }));
      event.preventDefault();
      return;
    }
    const delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!delta) return;
    event.preventDefault();
    const step = event.shiftKey ? 10 : 1;
    onChange(previous => ({ ...previous, options: resizeBackground(previous.options, direction, delta[0] * step, delta[1] * step) }));
  }
  async function exportImage(action) {
    if (issue || busy || !dimensions) return;
    const current = ++request.current;
    setBusy(action);
    setNotice({ text: '', error: false });
    try {
      if (action === 'copy' && (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined')) throw new Error('Image clipboard is unavailable. Use Download PNG instead.');
      const canvas = document.createElement('canvas');
      renderCodeImage(canvas, code, options, options.scale);
      if (action === 'copy') {
        // Pass the promise immediately to preserve the user gesture in Safari.
        const blob = canvasPng(canvas);
        // A rejected clipboard call can return before encoding finishes.
        void blob.catch(() => {});
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      } else {
        const image = await canvasPng(canvas);
        if (current !== request.current) return;
        const url = URL.createObjectURL(image);
        const link = document.createElement('a');
        link.href = url;
        link.download = imageFilename(options.title);
        document.body.append(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      if (current === request.current) setNotice({ text: action === 'copy' ? 'Image copied to clipboard.' : 'PNG downloaded.', error: false });
    } catch (error) {
      if (current === request.current) setNotice({ text: action === 'copy' ? 'Could not copy the image. Use Download PNG instead.' : error.message || 'Could not export this image. Try a lower scale.', error: true });
    } finally { if (current === request.current) setBusy(''); }
  }

  return <section className='tools-page code-image-page' aria-labelledby='code-image-title'>
    <header className='utility-heading code-image-heading'>
      <div><span className='utility-eyebrow'>TOOLS</span><h1 id='code-image-title'>Code to Image</h1><p className={notice.error || issue && code.trim() ? 'tool-error' : ''} role='status' aria-live='polite' aria-atomic='true'>{issue || notice.text || 'Click the title, code or background to edit.'}</p></div>
    </header>

    <div className='code-image-workspace'>
      <div className='code-image-preview-panel' onPointerDownCapture={event => {
        // Native light-dismiss runs before click; remember which trigger was open.
        pointerPanel.current = event.target.closest('[data-panel]') ? panel?.kind : null;
      }}>
        <div className='code-image-preview-heading'><h2>Preview</h2><div className='code-image-export'>
          <label className='code-image-scale'><span className='sr-only'>Export scale</span><select aria-label='Export scale' value={options.scale} onChange={event => setting('scale', Number(event.target.value))}>{[1, 2, 3].map(value => <option key={value} value={value}>{value}×</option>)}</select></label>
          <button type='button' aria-label={busy === 'copy' ? 'Copying image' : 'Copy image'} onClick={() => exportImage('copy')} disabled={Boolean(issue || busy)}><ExportIcon copy/><span className='code-image-label-wide'>{busy === 'copy' ? 'Copying…' : 'Copy image'}</span><span className='code-image-label-short' aria-hidden='true'>{busy === 'copy' ? 'Copying…' : 'Copy'}</span></button>
          <button type='button' className='code-image-primary' aria-label={busy === 'download' ? 'Exporting PNG' : 'Download PNG'} onClick={() => exportImage('download')} disabled={Boolean(issue || busy)}><ExportIcon/><span className='code-image-label-wide'>{busy === 'download' ? 'Exporting…' : 'Download PNG'}</span><span className='code-image-label-short' aria-hidden='true'>{busy === 'download' ? 'Saving…' : 'Download'}</span></button>
        </div></div>
        <div className='code-image-toolbar'>
          <div className='code-image-style-actions'>
            <button type='button' data-panel='background' onClick={event => openPanel('background', event)} aria-haspopup='dialog' aria-expanded={panel?.kind === 'background'}><span className={'code-image-color-dot' + (!background.colors ? ' is-transparent' : '')} style={{ background: background.css }} aria-hidden='true'/>Background</button>
            <button type='button' data-panel='code' onClick={event => openPanel('code', event)} aria-haspopup='dialog' aria-expanded={panel?.kind === 'code'}><span className='code-image-type-icon' aria-hidden='true'>Aa</span>Code style</button>
            <button type='button' data-panel='options' onClick={event => openPanel('options', event)} aria-haspopup='dialog' aria-expanded={panel?.kind === 'options'}><SettingsIcon/>Options</button>
          </div>
          <div className='code-image-source-heading'><label htmlFor='code-image-source' className='sr-only'>Your code</label><button type='button' onClick={() => { setCode(codeExample); editorRef.current?.focus(); }}>Example</button><button type='button' onClick={() => { setCode(''); editorRef.current?.focus(); }} disabled={!code}>Clear</button></div>
        </div>
        <div className={'code-image-stage' + (dragScale !== null ? ' is-resizing' : '')} ref={stageRef}>
          <div className='code-image-frame' style={dimensions ? { width: dimensions.width * previewScale, height: dimensions.height * previewScale } : { width: '100%', minHeight: 180 }}>
            {dimensions?.title && <input ref={titleRef} className={'code-image-inline-title' + (editing === 'title' ? ' is-editing' : '')} aria-label='Window title' title='Edit window title' value={options.title} maxLength={80} placeholder='untitled.js' spellCheck={false} autoComplete='off'
              style={{ left: dimensions.title.left * previewScale, top: (dimensions.title.top + 22) * previewScale - 22, width: Math.max(44, dimensions.title.width * previewScale), '--ci-code-muted': theme.muted, '--ci-code-bg': theme.background }}
              onChange={event => setting('title', event.target.value)} onFocus={() => { titleOriginal.current = options.title; setEditing('title'); }} onBlur={() => setEditing('')}
              onKeyDown={event => {
                if (event.nativeEvent.isComposing) return;
                if (event.key === 'Escape') setting('title', titleOriginal.current);
                if (event.key === 'Enter' || event.key === 'Escape') { event.preventDefault(); event.currentTarget.blur(); }
              }}/>}
            <div className='code-image-surface' style={dimensions ? { width: dimensions.width, height: dimensions.height, transform: 'scale(' + previewScale + ')' } : undefined}>
              <canvas ref={canvasRef} role='img' aria-label={'Code image preview' + (options.title ? ': ' + options.title : '')}/>
              <button type='button' className='code-image-background-target' data-panel='background' aria-label='Edit background' title='Edit background' aria-haspopup='dialog' onClick={event => openPanel('background', event)}/>
              {dimensions && <button type='button' className='code-image-window-target' data-panel='code' aria-label='Edit code style' title='Edit code style' aria-haspopup='dialog' style={dimensions.card} onClick={event => openPanel('code', event)}/>}
              <textarea id='code-image-source' ref={editorRef} className={'code-image-inline-editor' + (inputIssue && code.trim() || renderError ? ' has-error' : '')}
                value={code} onChange={event => setCode(event.target.value)} onFocus={() => setEditing('code')} onBlur={() => setEditing('')}
                maxLength={MAX_CODE_LENGTH} spellCheck={false} autoCorrect='off' autoCapitalize='off' wrap='soft' aria-describedby='code-image-editor-help'
                placeholder='Paste your code or start typing...'
                style={{ ...(dimensions ? { left: dimensions.editor.left, top: dimensions.editor.top, width: dimensions.editor.width, height: dimensions.editor.height, fontSize: dimensions.editor.fontSize, lineHeight: dimensions.editor.lineHeight + 'px' } : { inset: 24 }), '--ci-code-ink': theme.foreground, '--ci-code-bg': theme.background }}/>
            </div>
            {dimensions && resizeHandles.map(([direction, label]) => <button key={direction} type='button' className={'code-image-resize-handle handle-' + direction} aria-label={'Resize ' + label + ' background'} title={'Resize ' + label + ' background. Arrow keys adjust; Shift: 10 px.'}
              onPointerDown={event => startResize(event, direction)} onPointerMove={moveResize} onPointerUp={endResize} onPointerCancel={endResize} onLostPointerCapture={endResize} onKeyDown={event => resizeKey(event, direction)}/>) }
          </div>
        </div>
        <div className='code-image-preview-footer'><span id='code-image-editor-help'>{code.split(/\r\n?|\n/).length} lines · {code.length.toLocaleString()} / 20,000</span><button type='button' className='code-image-dimensions' data-panel='size' aria-label='Canvas size' aria-haspopup='dialog' aria-expanded={panel?.kind === 'size'} onClick={event => openPanel('size', event)}>{dimensions ? `${dimensions.width * options.scale} × ${dimensions.height * options.scale} px` : 'Canvas size'}<SettingsIcon/></button></div>
        {panel && <CodeImagePopover key={panel.kind} panel={panel} onClose={() => setPanel(null)}>
          {panel.kind === 'background' && <>
            <fieldset className='code-image-backgrounds'><legend>Presets</legend><div>{backgrounds.map(item => <button key={item.id} type='button' className={'code-image-swatch' + (!item.colors ? ' is-transparent' : '')} style={{ '--swatch': item.css }} onClick={() => setting('background', item.id)} aria-label={item.label + ' background'} title={item.label} aria-pressed={options.background === item.id}><span aria-hidden='true'>{options.background === item.id ? '✓' : ''}</span></button>)}</div></fieldset>
            <fieldset className='code-image-custom-colors'><legend>Custom gradient</legend><div>{(background.colors || backgrounds[0].colors).map((color, index) => <label key={index}>{['Start', 'Middle', 'End'][index]}<input type='color' value={color} onChange={event => customColor(index, event.target.value)}/></label>)}</div></fieldset>
            <div className='code-image-fields'>
              <label>Horizontal padding<input type='number' min='0' max={MAX_BACKGROUND_PADDING} step='1' value={padding.x} onChange={event => setPadding('x', event.target.value)}/></label>
              <label>Vertical padding<input type='number' min='0' max={MAX_BACKGROUND_PADDING} step='1' value={padding.y} onChange={event => setPadding('y', event.target.value)}/></label>
            </div>
          </>}
          {panel.kind === 'code' && <>
            <fieldset className='code-image-themes'><legend>Theme</legend><div>{Object.entries(themes).map(([id, item]) => <button key={id} type='button' data-theme={id} aria-pressed={options.theme === id} onClick={() => setting('theme', id)} style={{ '--ci-theme-bg': item.background, '--ci-theme-ink': item.foreground, '--ci-theme-accent': item.keyword }}><span aria-hidden='true'>Aa</span>{item.label}{options.theme === id && <span className='code-image-theme-check' aria-hidden='true'>✓</span>}</button>)}</div></fieldset>
            <label>Font size<select value={options.fontSize} onChange={event => setting('fontSize', Number(event.target.value))}>{[12, 14, 16, 18, 20].map(value => <option key={value} value={value}>{value} px</option>)}</select></label>
          </>}
          {panel.kind === 'size' && <>
            <label>Canvas width<select value={options.width} onChange={event => setting('width', Number(event.target.value))}>{[...new Set([560, 720, 960, 1200, options.width])].sort((a, b) => a - b).map(value => <option key={value} value={value}>{value} px</option>)}</select></label>
            <div className='code-image-fields'>
              <label>Horizontal padding<input type='number' min='0' max={MAX_BACKGROUND_PADDING} step='1' value={padding.x} onChange={event => setPadding('x', event.target.value)}/></label>
              <label>Vertical padding<input type='number' min='0' max={MAX_BACKGROUND_PADDING} step='1' value={padding.y} onChange={event => setPadding('y', event.target.value)}/></label>
            </div>
          </>}
          {panel.kind === 'options' && <>
            <label>Language<select value={options.language} onChange={event => setting('language', event.target.value)}>{languages.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
            <div className='code-image-toggles'>{[['lineNumbers', 'Line numbers'], ['shadow', 'Shadow'], ['windowHeader', 'Window header']].map(([key, label]) => <label key={key}><input type='checkbox' checked={options[key]} onChange={event => setting(key, event.target.checked)}/><span>{label}</span></label>)}</div>
            <button className='code-image-reset' type='button' onClick={() => onChange(previous => ({ ...previous, options: { ...defaultImageOptions } }))}>Reset style</button>
          </>}
        </CodeImagePopover>}
      </div>
    </div>
    <p className='tool-privacy'>Your code stays in this tab. Nothing is uploaded or saved. Leaving Tools or reloading clears the draft.</p>
  </section>;
}
