export function exceedsCanvasBudget(width, height, scale) {
  const w = width * scale;
  const h = height * scale;
  return w > 16384 || h > 16384 || w * h > 24000000;
}

export function canvasPng(canvas) {
  return new Promise((resolve, reject) => canvas.toBlob(blob => {
    if (blob) resolve(blob);
    else reject(new Error('Could not create the PNG. Try a lower scale.'));
  }, 'image/png'));
}

export class CanvasExporter {
  constructor(renderCanvas) {
    this.renderCanvas = renderCanvas;
  }

  async encode(signal, encoder = canvasPng) {
    signal.throwIfAborted();
    const canvas = await this.renderCanvas();
    signal.throwIfAborted();
    const blob = await encoder(canvas);
    signal.throwIfAborted();
    return blob;
  }

  async copy(signal) {
    if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') {
      throw new Error('Image clipboard is unavailable.');
    }
    // Start the write inside the button gesture, even for asynchronous renderers.
    const png = this.encode(signal);
    // Clipboard access can be denied before the encoder settles.
    void png.catch(() => {});
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
  }

  async download(filename, signal, encode = canvasPng) {
    const blob = await this.encode(signal, encode);
    if (signal.aborted) return;
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    try {
      link.href = url;
      link.download = filename;
      document.body.append(link);
      link.click();
    } finally {
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  }
}
