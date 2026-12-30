import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { clampPoint, imagePoint, loadTextImage, renderTextImage } from './image-text';
import { ExportIcon } from './image-export-icons';
import { useImageExport } from './use-image-export';
import './image-text-page.css';

export default function ImageTextPage({ draft, onChange }) {
  const { source, layers, selectedId } = draft;
  const selected = layers.find(layer => layer.id === selectedId);
  const canvas = useRef(null);
  const renderedSource = useRef(null);
  const page = useRef(null);
  const textInput = useRef(null);
  const importRequest = useRef(null);
  const pointer = useRef(null);
  const [bounds, setBounds] = useState([]);
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [renderError, setRenderError] = useState('');
  const { exportImage, busy, notice, copied } = useImageExport(draft, () => canvas.current, () => 'edited-image.png');

  useEffect(() => () => importRequest.current?.abort(), []);
  useLayoutEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const update = () => page.current.style.setProperty('--image-stage-height', `${viewport.height * 0.6}px`);
    update();
    viewport.addEventListener('resize', update);
    return () => viewport.removeEventListener('resize', update);
  }, []);
  useLayoutEffect(() => {
    if (!source) return;
    try {
      setBounds(renderTextImage(canvas.current, source, layers, renderedSource.current !== source));
      renderedSource.current = source;
      setRenderError('');
    } catch {
      setBounds([]);
      setRenderError('Could not render this image. Try uploading a smaller image.');
    }
  }, [source, layers]);

  async function importImage(input) {
    importRequest.current?.abort();
    const request = new AbortController();
    importRequest.current = request;
    setError('');
    setLoading(true);
    try {
      const next = await loadTextImage(input, request.signal);
      if (request.signal.aborted) return;
      pointer.current = null;
      onChange(previous => {
        // A local copy of a blocked image can recover a draft without redoing its layout.
        const keepLayers = typeof input !== 'string' && previous.source?.exportable === false &&
          previous.source.width === next.width && previous.source.height === next.height;
        return keepLayers ? { ...previous, source: next } : { source: next, layers: [], selectedId: null };
      });
    } catch (failure) {
      if (!request.signal.aborted) setError(failure.message);
    } finally {
      if (!request.signal.aborted) {
        setLoading(false);
        importRequest.current = null;
      }
    }
  }

  function exportCurrentImage(action) {
    setError('');
    return exportImage(action);
  }

  function selectLayer(id) {
    onChange(previous => ({ ...previous, selectedId: id }));
  }

  function addLayer(point, focus = true) {
    const id = crypto.randomUUID?.() ?? String(Math.random());
    const size = Math.max(1, Math.min(512, Math.round(Math.min(source.width, source.height) * 0.08)));
    const layer = { id, text: '', size, color: '#ffffff', ...clampPoint(point.x, point.y, source) };
    onChange(previous => ({ ...previous, layers: [...previous.layers, layer], selectedId: id }));
    if (focus) requestAnimationFrame(() => textInput.current?.focus());
  }

  function updateLayer(id, fields) {
    onChange(previous => ({ ...previous, layers: previous.layers.map(layer => layer.id === id ? { ...layer, ...fields } : layer) }));
  }

  function removeLayer() {
    onChange(previous => {
      const remaining = previous.layers.filter(layer => layer.id !== selectedId);
      return { ...previous, layers: remaining, selectedId: remaining.at(-1)?.id ?? null };
    });
  }

  function startPointer(event) {
    if (event.button !== 0 || pointer.current || loading || renderError) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const point = imagePoint(event.clientX, event.clientY, rect, source);
    const hitPadding = (event.pointerType === 'touch' ? 12 : 5) * source.width / rect.width;
    const target = bounds.findLast(layer => point.x >= layer.x - hitPadding && point.x <= layer.x + layer.width + hitPadding &&
      point.y >= layer.y - hitPadding && point.y <= layer.y + layer.height + hitPadding);
    event.currentTarget.setPointerCapture(event.pointerId);
    pointer.current = { id: event.pointerId, rect, point, target, x: event.clientX, y: event.clientY, moved: false };
    if (target) selectLayer(target.id);
  }

  function movePointer(event) {
    const active = pointer.current;
    if (!active || active.id !== event.pointerId) return;
    active.moved ||= Math.hypot(event.clientX - active.x, event.clientY - active.y) >= 4;
    if (!active.moved || !active.target) return;
    const point = imagePoint(event.clientX, event.clientY, active.rect, source);
    updateLayer(active.target.id, clampPoint(active.target.x + point.x - active.point.x, active.target.y + point.y - active.point.y, source));
  }

  function endPointer(event) {
    const active = pointer.current;
    if (!active || active.id !== event.pointerId) return;
    pointer.current = null;
    if (event.type === 'pointerup' && !active.target && !active.moved) {
      // Touch users can choose the text field without the keyboard covering the preview.
      addLayer(active.point, event.pointerType !== 'touch');
    }
  }

  const selection = bounds.find(layer => layer.id === selectedId);
  const warning = source?.exportable === false ? 'This image host blocks export. Save the image, then choose Upload image to use a local copy.' : '';
  const exportDisabled = !source?.exportable || loading || Boolean(renderError || busy);

  return <section ref={page} className='tools-page image-text-page' aria-labelledby='image-text-title'>
    <header className='utility-heading'>
      <span className='utility-eyebrow'>TOOLS</span>
      <h1 id='image-text-title'>Image Text Editor</h1>
      <p>Add text, including Vietnamese, and export the image at its original size.</p>
    </header>

    <div className='image-text-import'>
      <label className='image-text-upload'>Upload image<input type='file' accept='image/*' onChange={event => {
        const file = event.target.files[0];
        event.target.value = '';
        if (file) void importImage(file);
      }}/></label>
      <form onSubmit={event => { event.preventDefault(); void importImage(url); }}>
        <label>Direct image URL<input type='text' inputMode='url' value={url} onChange={event => setUrl(event.target.value)} placeholder='https://example.com/image.png'/></label>
        <button type='submit' disabled={!url.trim()}>Load URL</button>
      </form>
    </div>
    <div className='image-text-status' role='status' aria-atomic='true'>
      <p className={error || renderError || notice.error ? 'tool-error' : ''}>{loading ? 'Loading image…' : error || renderError || notice.text}</p>
      {warning && <p>{warning}</p>}
    </div>

    {source ? <div className='image-text-workspace'>
      <section className='image-text-panel' aria-labelledby='image-text-preview-title'>
        <div className='image-text-bar'><h2 id='image-text-preview-title'>Preview</h2><span>{source.width} × {source.height} px</span></div>
        <div className='image-text-stage'>
          <div className='image-text-surface' style={{ '--image-width': `${source.width}px`, '--image-ratio': source.width / source.height }}>
            <canvas ref={canvas} role='img' aria-label='Edited image preview' aria-describedby='image-text-help'
              onPointerDown={startPointer} onPointerMove={movePointer} onPointerUp={endPointer} onPointerCancel={endPointer} onLostPointerCapture={endPointer}/>
            {!renderError && selection && <span className='image-text-selection' aria-hidden='true' style={{
              left: `${selection.x / source.width * 100}%`, top: `${selection.y / source.height * 100}%`,
              width: `${selection.width / source.width * 100}%`, height: `${selection.height / source.height * 100}%`
            }}/>}
          </div>
        </div>
        <p className='image-text-help' id='image-text-help'>Click or tap to place text. Drag a layer to move it.</p>
        <div className='image-text-bar image-text-actions'>
          <button type='button' className='image-text-primary' disabled={exportDisabled} onClick={() => exportCurrentImage('copy')}><ExportIcon kind={copied ? 'check' : 'copy'}/>{copied ? 'Copied' : 'Copy image'}</button>
          <button type='button' disabled={exportDisabled} onClick={() => exportCurrentImage('download')}><ExportIcon/>Download PNG</button>
        </div>
      </section>

      <section className='image-text-panel image-text-controls' aria-labelledby='image-text-layers-title'>
        <div className='image-text-bar'><h2 id='image-text-layers-title'>Text layers</h2><button type='button' disabled={loading} onClick={() => addLayer({ x: source.width * 0.15, y: source.height * 0.15 })}>Add text</button></div>
        {layers.length > 0 ? <div className='image-text-fields'>
          <label htmlFor='image-text-layer'>Layer</label><select id='image-text-layer' value={selectedId ?? ''} onChange={event => selectLayer(event.target.value)}>
            {layers.map((layer, index) => <option key={layer.id} value={layer.id}>{index + 1}. {layer.text.trim().slice(0, 48) || 'New text'}</option>)}
          </select>
          {selected && <>
            <label>Text<textarea key={selected.id} ref={textInput} rows={3} maxLength={2000} value={selected.text} onChange={event => updateLayer(selected.id, { text: event.target.value })} placeholder='Nhập văn bản…'/></label>
            <div className='image-text-field-row'>
              <label>Size (px)<input key={selected.id} type='number' min='1' max='512' value={selected.size} onChange={event => {
                const value = event.target.valueAsNumber;
                if (Number.isFinite(value)) updateLayer(selected.id, { size: Math.max(1, Math.min(512, Math.round(value))) });
              }}/></label>
              <label>Color<input type='color' value={selected.color} onChange={event => updateLayer(selected.id, { color: event.target.value })}/></label>
              {['x', 'y'].map(axis => <label key={axis}>{axis.toUpperCase()} (px)<input type='number' min='0' max={source[axis === 'x' ? 'width' : 'height'] - 1} value={selected[axis]} onChange={event => {
                const value = event.target.valueAsNumber;
                if (Number.isFinite(value)) updateLayer(selected.id, clampPoint(axis === 'x' ? value : selected.x, axis === 'y' ? value : selected.y, source));
              }}/></label>)}
            </div>
            <button type='button' onClick={removeLayer}>Remove layer</button>
          </>}
        </div> : <p className='image-text-help'>Place text on the image or choose Add text to get started.</p>}
      </section>
    </div> : <div className='image-text-empty'>Upload an image or enter its direct URL to get started.</div>}
    <p className='tool-privacy'>Images and edits are processed in this tab. Leaving Tools or reloading clears the draft.</p>
  </section>;
}
