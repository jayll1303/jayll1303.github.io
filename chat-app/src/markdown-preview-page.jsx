import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import DOMPurify from 'dompurify';
import { backgrounds } from './code-image-presets';
import { defaultMarkdownOptions, markdownExample, markdownThemes } from './markdown-preview-presets';
import { markdownFilename, markdownImageIssue, markdownIssue, markdownSurfaceStyle, markdownToHtml, pdfFilename, sanitizeMarkdownHtml } from './markdown-preview';
import { markdownCanvasPdf, renderMarkdownCanvas } from './markdown-export';
import CodeImagePopover from './code-image-popover';
import './markdown-preview-page.css';

import { ExportIcon, SettingsIcon } from './image-export-icons';
import { useImageExport } from './use-image-export';

function ChevronIcon() {
  return <svg className='markdown-chevron' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.7' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'><path d='m6 9 6 6 6-6'/></svg>;
}

function DownloadOptions({ disabled, busy, onPng, onPdf }) {
  const id = useId();
  const trigger = useRef(null);
  const popup = useRef(null);
  const [open, setOpen] = useState(false);

  useLayoutEffect(() => {
    if (!open) return;
    const element = popup.current;
    function position() {
      const viewport = window.visualViewport;
      const left = (viewport?.offsetLeft || 0) + 12;
      const top = (viewport?.offsetTop || 0) + 12;
      const width = viewport?.width || innerWidth;
      const height = viewport?.height || innerHeight;
      element.style.maxHeight = Math.max(44, height - 24) + 'px';
      const anchor = trigger.current.getBoundingClientRect();
      const bounds = element.getBoundingClientRect();
      const below = anchor.bottom + 8;
      const y = below + bounds.height <= top + height - 24 ? below : anchor.top - bounds.height - 8;
      element.style.left = Math.max(left, Math.min(anchor.right - bounds.width, left + width - bounds.width - 24)) + 'px';
      element.style.top = Math.max(top, Math.min(y, top + height - bounds.height - 24)) + 'px';
    }
    position();
    element.querySelector('button')?.focus({ preventScroll: true });
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    window.visualViewport?.addEventListener('resize', position);
    window.visualViewport?.addEventListener('scroll', position);
    return () => {
      window.removeEventListener('resize', position);
      window.removeEventListener('scroll', position, true);
      window.visualViewport?.removeEventListener('resize', position);
      window.visualViewport?.removeEventListener('scroll', position);
    };
  }, [open]);

  function choose(action) {
    popup.current.hidePopover();
    action();
  }

  return <>
    <button ref={trigger} type='button' className='markdown-download-trigger' popoverTarget={id} aria-haspopup='dialog' aria-expanded={open} disabled={disabled}><ExportIcon/><span>{busy === 'download' || busy === 'pdf' ? 'Saving…' : 'Download'}</span><ChevronIcon/></button>
    <div ref={popup} id={id} className='markdown-download-options' popover='auto' role='dialog' aria-label='Download options' onToggle={() => {
      const isOpen = popup.current.matches(':popover-open');
      setOpen(isOpen);
      if (!isOpen && (popup.current.contains(document.activeElement) || document.activeElement === document.body)) trigger.current?.focus({ preventScroll: true });
    }}>
      <button type='button' aria-label='Download PNG' onClick={() => choose(onPng)} disabled={disabled}><ExportIcon/><span><strong>PNG image</strong><small>Share or paste anywhere</small></span></button>
      <button type='button' aria-label='Download PDF' onClick={() => choose(onPdf)} disabled={disabled}><ExportIcon kind='pdf'/><span><strong>PDF document</strong><small>Keeps this layout as an image</small></span></button>
    </div>
  </>;
}

function ExportSurface({ html, options, exportRef, scale, onStyle }) {
  return <article ref={exportRef} className='markdown-export-surface' data-panel='background' style={{ ...markdownSurfaceStyle(options), transform: `scale(${scale})` }} onClick={event => {
    if (event.target === event.currentTarget) onStyle('background', event);
    else if (event.target === event.currentTarget.firstElementChild) onStyle('text', event);
  }}>
    <div className='markdown-export-card' data-panel='text' dangerouslySetInnerHTML={{ __html: html }}/>
  </article>;
}

export default function MarkdownPreviewPage({ draft, onChange }) {
  const markdown = draft.markdown || '';
  const options = { ...defaultMarkdownOptions, ...(draft.options || {}) };
  const exportRef = useRef(null);
  const editorRef = useRef(null);
  const stageRef = useRef(null);
  const pointerPanel = useRef(null);
  const styleTriggers = useRef({});
  const [panel, setPanel] = useState(null);
  const [view, setView] = useState({ width: 860, height: 100, scale: 1 });
  const { exportImage, busy, notice, copied } = useImageExport(
    draft,
    () => renderMarkdownCanvas(exportClone(), options.scale),
    () => markdownFilename(markdown),
    { name: () => pdfFilename(markdown), encode: canvas => markdownCanvasPdf(canvas, options.scale) }
  );
  const parsed = useMemo(() => {
    const error = markdownIssue(markdown);
    if (error) return { html: '', error };
    try { return { html: sanitizeMarkdownHtml(markdownToHtml(markdown), DOMPurify), error: '' }; }
    catch { return { html: '', error: 'Could not render this Markdown. Try a shorter document.' }; }
  }, [markdown]);
  const issue = parsed.error || (markdown.trim() ? markdownImageIssue(view.width, view.height, options.scale) : '');
  const disabled = Boolean(issue || !markdown.trim() || busy);
  const background = backgrounds.find(item => item.id === options.background) || backgrounds[0];

  useEffect(() => {
    let frame;
    function focusInput() {
      if (!window.matchMedia('(min-width: 761px) and (pointer: fine)').matches || document.querySelector('dialog[open]')) return;
      editorRef.current?.focus({ preventScroll: true });
    }
    function scheduleFocus() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(focusInput);
    }
    function searchClosed(event) {
      if (event.target.matches('.search-dialog')) scheduleFocus();
    }
    scheduleFocus();
    document.addEventListener('close', searchClosed, true);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('close', searchClosed, true);
    };
  }, []);
  useLayoutEffect(() => {
    const stage = stageRef.current;
    const surface = exportRef.current;
    if (!surface) return;
    const measure = () => {
      const style = getComputedStyle(stage);
      const available = stage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      const width = surface.offsetWidth;
      const height = surface.offsetHeight;
      const scale = Math.min(1, Math.max(1, available) / width);
      setView(previous => previous.width === width && previous.height === height && previous.scale === scale ? previous : { width, height, scale });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    observer.observe(surface);
    return () => observer.disconnect();
  }, [parsed.html, parsed.error, markdown.trim() !== '', options.width, options.padding, options.fontSize]);

  function updateMarkdown(value) {
    onChange(previous => ({ ...previous, markdown: value }));
  }

  function updateOption(key, value) {
    onChange(previous => ({ ...previous, options: { ...defaultMarkdownOptions, ...previous.options, [key]: value } }));
  }

  function openPanel(kind, event, direct = false) {
    const opener = direct ? styleTriggers.current[kind] : event.currentTarget;
    const rect = opener.getBoundingClientRect();
    const x = event.detail ? event.clientX + 8 : rect.left;
    const y = event.detail ? event.clientY + 8 : rect.bottom + 8;
    const wasOpen = event.detail > 0 && pointerPanel.current === kind;
    pointerPanel.current = null;
    const isOpen = Boolean(document.getElementById('markdown-image-inspector')?.matches(':popover-open'));
    setPanel(previous => wasOpen || previous?.kind === kind && isOpen ? null : { kind, opener, x, y });
  }

  function paddingControl() {
    return <label>Padding<select value={options.padding} onChange={event => updateOption('padding', Number(event.target.value))}>{[0, 24, 48, 72, 96].map(value => <option value={value} key={value}>{value} px</option>)}</select></label>;
  }

  function clear() {
    updateMarkdown('');
    editorRef.current?.focus();
  }

  function exportClone() {
    if (!exportRef.current) throw new Error('The preview is not ready yet.');
    const clone = exportRef.current.cloneNode(true);
    clone.style.margin = '0';
    clone.style.transform = 'none';
    clone.style.maxWidth = 'none';
    return clone;
  }

  return <section className='tools-page markdown-preview-page' aria-labelledby='markdown-preview-title'>
    <header className='utility-heading markdown-preview-heading'>
      <h1 id='markdown-preview-title'>Markdown Preview</h1><p>Preview Markdown, copy an image or download a PDF.</p>
    </header>

    <div className='markdown-preview-layout'>
      <section className='markdown-editor-panel' aria-labelledby='markdown-source-title'>
        <div className='markdown-panel-heading'><h2 id='markdown-source-title'><label htmlFor='markdown-source'>Markdown</label></h2><div className='markdown-source-actions'>{!markdown && <button type='button' onClick={() => updateMarkdown(markdownExample)}>Try an example</button>}{markdown && <button type='button' onClick={clear}>Clear</button>}</div></div>
        <textarea ref={editorRef} id='markdown-source' value={markdown} onChange={event => updateMarkdown(event.target.value)} spellCheck={false} autoCapitalize='off' autoCorrect='off' aria-invalid={Boolean(parsed.error)} aria-describedby={'markdown-source-help' + (parsed.error ? ' markdown-source-error' : '')} placeholder={'Paste a Markdown table or document…\nThe preview updates as you type.'}/>
        <div className='markdown-editor-footer'><span id='markdown-source-help'>Tables, lists, headings & more</span><span className={markdown.length > 45000 ? '' : 'sr-only'}>{markdown.length.toLocaleString()} / 50,000 characters</span></div>
        {parsed.error && <p className='tool-error markdown-source-error' id='markdown-source-error' role='alert'>{parsed.error}</p>}
      </section>

      <section className='markdown-output-panel' aria-labelledby='markdown-output-title' onPointerDownCapture={event => {
        // Native light dismiss happens before click, as in Code to Image.
        pointerPanel.current = event.target.closest('[data-panel]') ? panel?.kind : null;
      }}>
        <div className='markdown-output-heading'><h2 id='markdown-output-title'>Preview</h2><div className='markdown-export-actions'>
          <button type='button' className='markdown-primary-action' aria-label={busy === 'copy' ? 'Copying image' : copied ? 'Copied' : 'Copy image'} onClick={() => exportImage('copy')} disabled={disabled}><ExportIcon kind={copied ? 'check' : 'copy'}/><span>{busy === 'copy' ? 'Copying…' : copied ? 'Copied' : 'Copy image'}</span></button>
          <DownloadOptions disabled={disabled} busy={busy} onPng={() => exportImage('download')} onPdf={() => exportImage('pdf')}/>
        </div></div>
        <div className='markdown-preview-toolbar'>
          <button type='button' ref={element => { styleTriggers.current.background = element; }} data-panel='background' onClick={event => openPanel('background', event)} aria-haspopup='dialog' aria-expanded={panel?.kind === 'background'}><span className={'markdown-background-dot' + (!background.colors ? ' is-transparent' : '')} style={{ background: background.css }} aria-hidden='true'/>Background</button>
          <button type='button' ref={element => { styleTriggers.current.text = element; }} data-panel='text' onClick={event => openPanel('text', event)} aria-haspopup='dialog' aria-expanded={panel?.kind === 'text'}><span className='markdown-type-icon' aria-hidden='true'>Aa</span>Text style</button>
          <button type='button' data-panel='options' onClick={event => openPanel('options', event)} aria-haspopup='dialog' aria-expanded={panel?.kind === 'options'}><SettingsIcon/>Options</button>
        </div>
        <div className='markdown-feedback' role='status' aria-live='polite' aria-atomic='true'>
          {(notice.text || issue && !parsed.error) && <p className={notice.error || issue ? 'tool-error' : copied ? 'sr-only' : ''}>{issue || notice.text}</p>}
          {notice.error && notice.action === 'copy' && <button type='button' className='markdown-copy-recovery' aria-label='Download PNG instead' disabled={disabled} onClick={() => exportImage('download')}>Download PNG</button>}
        </div>
        <div className='markdown-preview-stage' ref={stageRef} tabIndex={0} role='region' aria-label='Rendered Markdown preview'>
          {markdown.trim() && !parsed.error ? <div className='markdown-preview-frame' style={{ width: view.width * view.scale, height: view.height * view.scale }}><ExportSurface html={parsed.html} options={options} exportRef={exportRef} scale={view.scale} onStyle={(kind, event) => openPanel(kind, event, true)}/></div> : <div className='markdown-empty-preview'><span aria-hidden='true'>M↓</span><p>Your image appears here.</p><small>Paste Markdown to get started.</small></div>}
        </div>
        <div className='markdown-output-footer'><span>Click the background or card edge to style.</span><button type='button' className='markdown-dimensions' data-panel='size' aria-label='Canvas size' aria-haspopup='dialog' aria-expanded={panel?.kind === 'size'} onClick={event => openPanel('size', event)}>{markdown.trim() && !parsed.error ? `${view.width * options.scale} × ${view.height * options.scale} px` : 'Canvas size'}<SettingsIcon/></button></div>
        {panel && <CodeImagePopover key={panel.kind} id='markdown-image-inspector' className='markdown-image-inspector' title={({ background: 'Background', text: 'Text style', options: 'Options', size: 'Canvas size' })[panel.kind]} panel={panel} onClose={() => setPanel(null)}>
          {panel.kind === 'background' && <>
            <fieldset className='markdown-backgrounds'><legend>Presets</legend><div>{backgrounds.map(item => <button key={item.id} type='button' className={'markdown-background-swatch' + (!item.colors ? ' is-transparent' : '')} style={{ '--swatch': item.css }} onClick={() => updateOption('background', item.id)} aria-label={item.label + ' background'} title={item.label} aria-pressed={options.background === item.id}><span aria-hidden='true'>{options.background === item.id ? '✓' : ''}</span></button>)}</div></fieldset>
            {paddingControl()}
          </>}
          {panel.kind === 'text' && <>
            <fieldset className='markdown-themes'><legend>Theme</legend><div>{Object.entries(markdownThemes).map(([id, item]) => <button key={id} type='button' data-theme={id} aria-pressed={options.theme === id} onClick={() => updateOption('theme', id)} style={{ background: item.background, color: item.ink }}><span aria-hidden='true'>Aa</span>{item.label}</button>)}</div></fieldset>
            <label>Font size<select value={options.fontSize} onChange={event => updateOption('fontSize', Number(event.target.value))}>{[14, 16, 18, 20].map(value => <option value={value} key={value}>{value} px</option>)}</select></label>
          </>}
          {panel.kind === 'options' && <>
            <label>Image scale<select aria-label='Image scale' value={options.scale} onChange={event => updateOption('scale', Number(event.target.value))}>{[1, 2, 3].map(value => <option key={value} value={value}>{value}×</option>)}</select></label>
            <label className='markdown-shadow'><input type='checkbox' checked={options.shadow} onChange={event => updateOption('shadow', event.target.checked)}/>Shadow</label>
            <button type='button' className='markdown-reset' onClick={() => onChange(previous => ({ ...previous, options: { ...defaultMarkdownOptions } }))}>Reset style</button>
          </>}
          {panel.kind === 'size' && <>
            <label>Width<select value={options.width} onChange={event => updateOption('width', Number(event.target.value))}>{[560, 680, 860, 1040, 1200].map(value => <option value={value} key={value}>{value} px</option>)}</select></label>
            {paddingControl()}
          </>}
        </CodeImagePopover>}
      </section>
    </div>
    <p className='tool-privacy'>Only in this tab. Nothing is uploaded or saved.</p>
  </section>;
}
