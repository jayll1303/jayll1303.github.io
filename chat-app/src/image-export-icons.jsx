import React from 'react';

export function ExportIcon({ kind }) {
  return <svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.7' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
    {kind === 'check' ? <path d='m5 12 4 4L19 6'/> : kind === 'copy' ? <><rect x='8' y='8' width='12' height='12' rx='2'/><path d='M16 8V4H4v12h4'/></> : kind === 'pdf' ? <><path d='M7 3h7l4 4v14H7z'/><path d='M14 3v5h5M9 13h6M9 17h4'/></> : <><path d='M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4'/></>}
  </svg>;
}

export function SettingsIcon() {
  return <svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.7' strokeLinecap='round' aria-hidden='true'><path d='M4 7h7m4 0h5M4 17h3m4 0h9'/><circle cx='13' cy='7' r='2'/><circle cx='9' cy='17' r='2'/></svg>;
}
