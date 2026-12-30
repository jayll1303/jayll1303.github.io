import { exceedsCanvasBudget } from './canvas-exporter.js';

export function directImageUrl(value) {
  try {
    const url = new URL(value.trim());
    if (['http:', 'https:'].includes(url.protocol) && !url.username && !url.password) return url.href;
  } catch { /* Invalid or relative URL. */ }
  throw new Error('Enter a direct image URL that starts with http:// or https://.');
}

async function decodeImage(url, cors, signal) {
  signal.throwIfAborted();
  const image = new Image();
  if (cors) image.crossOrigin = 'anonymous';
  image.referrerPolicy = 'no-referrer';
  const abort = () => image.removeAttribute('src');
  signal.addEventListener('abort', abort, { once: true });
  try {
    image.src = url;
    await image.decode();
    signal.throwIfAborted();
    return image;
  } finally {
    signal.removeEventListener('abort', abort);
  }
}

export async function loadTextImage(source, signal) {
  const local = typeof source !== 'string';
  const url = local ? URL.createObjectURL(source) : directImageUrl(source);
  let exportable = true;
  let image;
  try {
    image = await decodeImage(url, !local, signal);
  } catch {
    signal.throwIfAborted();
    if (!local) {
      exportable = false;
      try {
        image = await decodeImage(url, false, signal);
      } catch { signal.throwIfAborted(); }
    }
  } finally {
    if (local) URL.revokeObjectURL(url);
  }
  if (!image) throw new Error(local ? 'Could not open this image. Choose a supported image file.' : 'Could not open this URL. Save the image and upload it from your device instead.');
  const { naturalWidth: width, naturalHeight: height } = image;
  if (!width || !height || exceedsCanvasBudget(width, height, 1)) {
    throw new Error('Choose an image up to 16,384 pixels per side and 24 megapixels.');
  }
  return { image, width, height, exportable };
}

export function imagePoint(x, y, rect, source) {
  return { x: (x - rect.left) * source.width / rect.width, y: (y - rect.top) * source.height / rect.height };
}

export function clampPoint(x, y, { width, height }) {
  return { x: Math.max(0, Math.min(width - 1, Math.round(x))), y: Math.max(0, Math.min(height - 1, Math.round(y))) };
}

export function renderTextImage(canvas, source, layers, reset) {
  // Resetting also clears the origin-taint flag when replacing a remote image.
  if (reset) {
    canvas.width = source.width;
    canvas.height = source.height;
  }
  const context = canvas.getContext('2d');
  context.clearRect(0, 0, source.width, source.height);
  context.drawImage(source.image, 0, 0, source.width, source.height);
  context.textBaseline = 'top';
  return layers.map(layer => {
    context.font = `${layer.size}px Arial, sans-serif`;
    context.fillStyle = layer.color;
    const lineHeight = layer.size * 1.25;
    let width = 0;
    const lines = layer.text.split('\n');
    lines.forEach((line, index) => {
      context.fillText(line, layer.x, layer.y + index * lineHeight);
      width = Math.max(width, context.measureText(line).width);
    });
    return { ...layer, width, height: lines.length * lineHeight };
  });
}
