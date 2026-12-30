import React, { useEffect, useRef, useState } from 'react';
import { formatJson, escapeString, unescapeString } from './tool-conversions';
import './tools-page.css';
import { tools, toolFor } from './tools-data';
import TimestampPage from './timestamp-page.jsx';
import DiffPage from './diff-page.jsx';
import Sha256Page from './sha256-page.jsx';
import PromptForge from './prompt-forge.jsx';
import { codeExample, defaultImageOptions } from './code-image-presets';
import { defaultMarkdownOptions } from './markdown-preview-presets';

const CodeImagePage = React.lazy(() => import('./code-image-page.jsx'));
const ImageTextPage = React.lazy(() => import('./image-text-page.jsx'));
const MarkdownPreviewPage = React.lazy(() => import('./markdown-preview-page.jsx'));

const emptyDraft = () => ({ left: '', right: '', side: 'left', error: '' });
function derive(draft, tool, setting) {
  const source = draft[draft.side];
  const opposite = draft.side === 'left' ? 'right' : 'left';
  if (source === '') return { ...draft, left: '', right: '', error: '' };
  try {
    const value = tool === 'json'
      ? formatJson(source, draft.side === 'left' ? setting : 0)
      : draft.side === 'left' ? escapeString(source, setting) : unescapeString(source, setting);
    return { ...draft, [opposite]: value, error: '' };
  } catch (error) {
    return { ...draft, [opposite]: '', error: error.message || 'Check the input and try again.' };
  }
}

// A format selection may reformat the right pane; typing still preserves it.
function reformatJson(draft, indent) {
  const source = draft[draft.side];
  if (source === '') return draft;
  try {
    return { ...draft, right: formatJson(source, indent), error: '' };
  } catch (error) {
    return { ...draft, error: error.message || 'Check the JSON and try again.' };
  }
}

export default function ToolsPage({ tool, onOpen }) {
  const [drafts, setDrafts] = useState(() => ({ json: emptyDraft(), string: emptyDraft(), timestamp: '', diff: { left: '', right: '' }, sha256: '', 'code-image': { code: codeExample, options: { ...defaultImageOptions } }, 'markdown-preview': { markdown: '', options: { ...defaultMarkdownOptions } } }));
  const [indent, setIndent] = useState(2);
  const [imageTextDraft, setImageTextDraft] = useState({ source: null, layers: [], selectedId: null });
  const [mode, setMode] = useState('json');
  const [feedback, setFeedback] = useState('');
  const [timestampUnit, setTimestampUnit] = useState('auto');
  const feedbackRequest = useRef(0);
  const activeTool = useRef(tool);
  activeTool.current = tool;
  useEffect(() => {
    invalidateFeedback();
    return () => { feedbackRequest.current += 1; };
  }, [tool]);
  function invalidateFeedback() {
    feedbackRequest.current += 1;
    setFeedback('');
  }
  function updateDraft(value) {
    invalidateFeedback();
    setDrafts(previous => ({ ...previous, [tool]: typeof value === 'function' ? value(previous[tool]) : value }));
  }
  const leftRef = useRef(null);
  const rightRef = useRef(null);
  const draft = drafts[tool] || drafts.json;
  const setting = tool === 'json' ? indent : mode;
  const isEmpty = draft.left === '' && draft.right === '';
  const labels = tool === 'json' ? ['Source JSON', 'Formatted JSON'] : ['Plain text', 'Escaped string'];
  function edit(side, value) {
    invalidateFeedback();
    setDrafts(previous => ({ ...previous, [tool]: derive({ ...previous[tool], [side]: value, side }, tool, setting) }));
  }
  function changeSetting(value) {
    if (tool === 'json') setIndent(value); else setMode(value);
    invalidateFeedback();
    setDrafts(previous => ({ ...previous, [tool]: tool === 'json' ? reformatJson(previous[tool], value) : derive(previous[tool], tool, value) }));
  }
  function copy(side) {
    return copyText(draft[side], labels[side === 'left' ? 0 : 1], side === 'left' ? leftRef.current : rightRef.current);
  }
  async function copyText(value, label, element) {
    const request = ++feedbackRequest.current;
    const requestedTool = tool;
    const isCurrent = () => request === feedbackRequest.current && requestedTool === activeTool.current;
    try {
      await navigator.clipboard.writeText(value);
      if (isCurrent()) setFeedback(label + ' copied.');
    } catch {
      if (!isCurrent()) return;
      if (element && element.isConnected) {
        if (typeof element.select === 'function') {
          element.focus();
          element.select();
        } else {
          const selection = window.getSelection();
          const range = document.createRange();
          range.selectNodeContents(element);
          selection?.removeAllRanges();
          selection?.addRange(range);
        }
        setFeedback('Clipboard unavailable. Text selected. Press Ctrl+C or Command+C to copy.');
      } else {
        setFeedback('Clipboard unavailable. Select the text and copy manually.');
      }
    }
  }
  function clear() {
    invalidateFeedback();
    setDrafts(previous => ({ ...previous, [tool]: emptyDraft() }));
    setFeedback('Both editors cleared.');
    leftRef.current?.focus();
  }
  function example() {
    edit('left', tool === 'json' ? JSON.stringify({ hello: 'world', items: [1, 2, 3], ready: true }) : 'Hello, world!\nA little text, ready to escape.');
    leftRef.current?.focus();
  }
  if (!tool) return <section className="tools-page" aria-labelledby="tools-title">
    <header className="utility-heading">
      <h1 id="tools-title">Tools</h1>
      <p>{tools.length ? 'Everything runs in your browser.' : 'No tools available.'}</p>
    </header>
    <div className="tool-collection">
      {tools.map(item => <a key={item.id} href={`#tools/${item.id}`} onClick={event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        onOpen({kind: 'tools', tool: item.id});
      }}>
        <span className="tool-symbol" aria-hidden="true">{item.symbol}</span>
        <span aria-hidden="true">↗</span>
        <h2>{item.title}</h2>
        <p>{item.summary || item.description}</p>
      </a>)}
    </div>
  </section>;
  if (tool === 'timestamp') return <TimestampPage value={drafts.timestamp} onChange={updateDraft} unit={timestampUnit} onUnitChange={value => { invalidateFeedback(); setTimestampUnit(value); }} onCopy={copyText} copyStatus={feedback} onNow={() => { setTimestampUnit('milliseconds'); updateDraft(String(Date.now())); }} onClear={() => updateDraft('')}/>;
  if (tool === 'diff') return <DiffPage draft={drafts.diff} onChange={(side, value) => { invalidateFeedback(); setDrafts(previous => ({ ...previous, diff: { ...previous.diff, [side]: value } })); }} onCopy={copyText} copyStatus={feedback} onClear={() => updateDraft({ left: '', right: '' })}/>;
  if (tool === 'sha256') return <Sha256Page value={drafts.sha256} onChange={updateDraft} onCopy={copyText} copyStatus={feedback}/>;
  if (tool === 'prompt-forge') return <PromptForge/>;
  if (tool === 'image-text') return <React.Suspense fallback={<div className='tools-page' role='status'>Loading Image Text Editor…</div>}><ImageTextPage draft={imageTextDraft} onChange={setImageTextDraft}/></React.Suspense>;
  if (tool === 'code-image') return <React.Suspense fallback={<div className='tools-page' role='status'>Loading Code to Image…</div>}><CodeImagePage draft={drafts['code-image']} onChange={updateDraft}/></React.Suspense>;
  if (tool === 'markdown-preview') return <React.Suspense fallback={<div className='tools-page' role='status'>Loading Markdown Preview…</div>}><MarkdownPreviewPage draft={drafts['markdown-preview']} onChange={updateDraft}/></React.Suspense>;
  return <section className='tools-page converter-page' aria-labelledby='tools-title'>
    <header className='utility-heading'><span className='utility-eyebrow'>TOOLS</span><h1 id='tools-title'>{toolFor(tool).title}</h1><p>{toolFor(tool).description}</p></header>
    <div className='tool-toolbar'><div className='tool-setting'><label htmlFor='tool-setting'>{tool === 'json' ? 'Format' : 'Encoding'}</label><select id='tool-setting' value={setting} onChange={event => changeSetting(tool === 'json' ? Number(event.target.value) : event.target.value)}>{tool === 'json' ? <><option value={2}>2 spaces</option><option value={4}>4 spaces</option><option value={0}>Minify</option></> : <><option value='json'>JSON string</option><option value='html'>HTML entities</option><option value='url'>URL component</option></>}</select></div><div className='tool-actions'>{isEmpty && <button type='button' onClick={example}>Try an example</button>}<button type='button' onClick={clear} disabled={isEmpty}>Clear</button></div></div>
    <p className='tool-help' id='tool-help'>Edit either field to update the other.{tool === 'string' && (mode === 'json' ? ' JSON includes the surrounding quotes.' : mode === 'html' ? ' HTML entities require a semicolon and decode once: &amp;lt; becomes &lt;.' : ' Encodes a URL component. A + stays a literal plus when decoding; spaces encode as %20.')}</p>
    <div className='tool-editors'>{['left', 'right'].map((side, index) => {
      const invalid = Boolean(draft.error) && draft.side === side;
      return <div className={'tool-pane' + (invalid ? ' has-error' : '')} key={side}><div className='tool-pane-heading'><label htmlFor={'tool-' + side}>{labels[index]}</label><button type='button' onClick={() => copy(side)} disabled={draft[side] === ''} aria-label={'Copy ' + labels[index].toLowerCase()}>Copy</button></div><textarea id={'tool-' + side} ref={side === 'left' ? leftRef : rightRef} value={draft[side]} onChange={event => edit(side, event.target.value)} aria-invalid={invalid} aria-describedby={'tool-help' + (invalid ? ' tool-error' : '')} spellCheck={false} autoCapitalize='off' autoCorrect='off' placeholder={tool === 'json' ? index === 0 ? 'Paste JSON here...' : 'Formatted JSON…' : index === 0 ? 'Type or paste plain text...' : 'Paste escaped text…'}/><div className='tool-pane-footer'><span>{draft[side].length.toLocaleString()} characters</span><span>Editable</span></div></div>;
    })}</div>
    <div className='tool-status' aria-live='polite' aria-atomic='true'>{draft.error && <p className='tool-error' id='tool-error'>{draft.error}</p>}<p>{feedback || (!draft.error ? isEmpty ? '' : 'Both editors are in sync.' : 'The other editor is cleared until this input is valid.')}</p></div>
    <p className='tool-privacy'>Your text stays in this tab. Nothing is uploaded or saved.</p>
  </section>;
}
