import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CanvasExporter } from './canvas-exporter';

const emptyNotice = { text: '', error: false };
const messages = { copy: 'Image copied to clipboard.', download: 'PNG downloaded.', pdf: 'PDF downloaded.' };

export function useImageExport(draft, renderCanvas, pngName, pdf) {
  const active = useRef(null);
  const [busy, setBusy] = useState('');
  const [notice, setNotice] = useState(emptyNotice);
  const copied = notice.action === 'copy' && !notice.error;

  useLayoutEffect(() => {
    setBusy('');
    setNotice(emptyNotice);
    return () => {
      active.current?.abort();
      active.current = null;
    };
  }, [draft]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setNotice(emptyNotice), 2500);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function exportImage(action) {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    const { signal } = controller;
    setBusy(action);
    setNotice(emptyNotice);
    try {
      const exporter = new CanvasExporter(renderCanvas);
      if (action === 'copy') await exporter.copy(signal);
      else if (action === 'pdf') await exporter.download(pdf.name(), signal, pdf.encode);
      else await exporter.download(pngName(), signal);
      if (!signal.aborted) setNotice({ action, text: messages[action], error: false });
    } catch (error) {
      const text = action === 'copy' ? 'Could not copy the image. Use Download PNG instead.' : error.message || 'Could not export this file.';
      if (!signal.aborted) setNotice({ action, text, error: true });
    } finally {
      if (!signal.aborted) {
        active.current = null;
        setBusy('');
      }
    }
  }

  return { exportImage, busy, notice, copied };
}
