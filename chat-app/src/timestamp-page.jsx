import React from 'react';
import { formatTimestamp } from './timestamp-converter';

export default function TimestampPage({ value, onChange, unit, onUnitChange, onCopy, copyStatus, onNow, onClear }) {
  let result = null, error = '';
  if (value) try { result = formatTimestamp(value, { unit }); } catch (cause) { error = cause.message; }
  const isDate = Boolean(value && !/^[+-]?\d+(?:\.\d+)?$/.test(value.trim()));
  const rows = result ? [['ISO date-time', result.iso], ['UTC', result.utc], ['Local time', result.local], ['Unix seconds', String(result.unixSeconds)], ['Unix milliseconds', String(result.unixMilliseconds)]] : [];
  return <section className='tools-page timestamp-page' aria-labelledby='tools-title'>
    <header className='utility-heading'><span className='utility-eyebrow'>TOOLS</span><h1 id='tools-title'>Timestamp Converter</h1><p>Convert Unix timestamps and ISO date-time values.</p></header>
    <div className="tool-toolbar">
      <div className="tool-setting">
        <label htmlFor="timestamp-unit">Unit</label>
        <select id="timestamp-unit" value={unit} onChange={event => onUnitChange(event.target.value)}>
          <option value="auto">Auto detect</option>
          <option value="seconds" disabled={isDate}>Seconds</option>
          <option value="milliseconds" disabled={isDate}>Milliseconds</option>
        </select>
      </div>
      <div className="tool-actions">
        <button type="button" onClick={onNow}>Now</button>
        <button type="button" onClick={onClear} disabled={!value}>Clear</button>
      </div>
    </div>
    <div className='tool-pane timestamp-entry'><div className='tool-pane-heading'><label htmlFor='timestamp-input'>Timestamp or date-time</label><button type='button' onClick={()=>onCopy(value,'Input')} disabled={!value}>Copy</button></div><input id='timestamp-input' value={value} onChange={event=>onChange(event.target.value)} placeholder={unit === 'milliseconds' ? '1735689600000' : '1735689600'} autoCapitalize='off' autoCorrect='off' aria-invalid={Boolean(error)} aria-describedby={error?'timestamp-error':'timestamp-help'}/></div>
    <p className="tool-help" id="timestamp-help">Enter seconds, milliseconds or an ISO date like <code>2025-01-01T00:00:00Z</code>. Dates without a time zone use UTC.</p>
    {error ? <p className='tool-error timestamp-error' id='timestamp-error' role='alert'>{error}</p> : result ? <div className='timestamp-results' aria-live='polite'>{rows.map(([label,text])=><div className='timestamp-row' key={label}><span>{label}</span><code>{text}</code><button type='button' onClick={()=>onCopy(text,label)} aria-label={'Copy '+label}>Copy</button></div>)}</div> : null}
    <div className="tool-status" role="status">{copyStatus}</div>
    <p className='tool-privacy'>Conversion happens in this tab. Nothing is uploaded or saved.</p>
  </section>;
}
