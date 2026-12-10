import React, { useEffect, useRef, useState } from 'react';
import { hashInputLimit, hashText } from './sha256';
import './sha256-page.css';

export default function Sha256Page({ value, onChange, onCopy, copyStatus }) {
  const [result, setResult] = useState(null);
  const inputRef = useRef(null);
  const shortRef = useRef(null);
  const fullRef = useRef(null);

  useEffect(() => {
    if (!window.matchMedia('(min-width: 761px) and (pointer: fine)').matches) return;
    let frame;
    function focusInput() {
      if (document.querySelector('dialog[open]')) return;
      inputRef.current?.focus({ preventScroll: true });
      document.removeEventListener('close', scheduleFocus, true);
    }
    function scheduleFocus() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(focusInput);
    }
    scheduleFocus();
    document.addEventListener('close', scheduleFocus, true);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('close', scheduleFocus, true);
    };
  }, []);

  useEffect(() => {
    if (value === '') return;
    let current = true;
    hashText(value).then(hash => {
      if (current) setResult({ value, ...hash });
    }).catch(error => {
      if (current) setResult({ value, error: error.message || 'Could not calculate SHA-256. Try again.' });
    });
    return () => { current = false; };
  }, [value]);

  const hash = value !== '' && result?.value === value ? result : null;
  const error = hash?.error || '';
  const ready = Boolean(hash?.fullHash);
  const busy = value !== '' && !hash;
  function clear() {
    onChange('');
    inputRef.current?.focus();
  }

  return <section className='tools-page sha256-page' aria-labelledby='tools-title'>
    <header className='utility-heading'><h1 id='tools-title'>SHA-256 Hash</h1><p>Paste text. Copy your 16-character hash.</p></header>
    <div className='sha256-entry'>
      <div className='sha256-field-heading'><label htmlFor='hash-input'>Text to hash</label><button type='button' className='sha256-clear' onClick={clear} disabled={value === ''}>Clear</button></div>
      <textarea id='hash-input' ref={inputRef} value={value} rows={2} onChange={event => onChange(event.target.value)} placeholder='Type or paste here…' spellCheck={false} autoCapitalize='off' autoCorrect='off' autoComplete='off' aria-invalid={Boolean(error)} aria-describedby={'hash-help hash-limit' + (error ? ' hash-error' : '')}/>
      <p className='sha256-hint' id='hash-help'>Spaces and line breaks are included.</p>
      <span id='hash-limit' className={value.length > hashInputLimit * .9 ? 'sha256-hint' : 'sr-only'}>{value.length.toLocaleString()} / {hashInputLimit.toLocaleString()} characters</span>
      {error && <p className='tool-error sha256-error' id='hash-error' role='alert'>{error}</p>}
    </div>
    <div className='sha256-result' aria-busy={busy}>
      <div className='sha256-field-heading'><label htmlFor='hash-short'>16-character hash</label><button type='button' className='sha256-copy' disabled={!ready} onClick={() => onCopy(hash.shortHash, 'Short hash', shortRef.current)} aria-label='Copy short hash'>{copyStatus === 'Short hash copied.' ? 'Copied' : 'Copy hash'}</button></div>
      <input id='hash-short' ref={shortRef} value={hash?.shortHash || ''} readOnly spellCheck={false} placeholder={error ? 'Unavailable' : busy ? 'Calculating…' : 'Your hash appears here'}/>
    </div>
    <div className='tool-status sha256-status' role='status' aria-live='polite' aria-atomic='true'>{copyStatus || (busy ? 'Calculating SHA-256…' : '')}</div>
    <details className='sha256-details'>
      <summary>Full SHA-256</summary>
      <div className='sha256-full'>
        <div className='sha256-field-heading'><label htmlFor='hash-full'>64-character hash</label><button type='button' disabled={!ready} onClick={() => onCopy(hash.fullHash, 'Full hash', fullRef.current)} aria-label='Copy full hash'>Copy</button></div>
        <textarea id='hash-full' ref={fullRef} value={hash?.fullHash || ''} rows={3} readOnly spellCheck={false} placeholder='Enter text above to see the full hash.'/>
      </div>
    </details>
    <p className='sha256-privacy'>Only in this tab. Nothing is uploaded or saved.</p>
  </section>;
}
