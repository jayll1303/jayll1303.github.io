import { markdownImageIssue } from './markdown-preview.js';

export async function renderMarkdownCanvas(snapshot, scale) {
  snapshot.style.position = 'relative';
  const host = document.createElement('div');
  host.style.cssText = 'position:absolute;left:-100000px;top:0;pointer-events:none;';
  host.append(snapshot);
  document.body.append(host);
  try {
    await document.fonts.ready;
    const width = Math.ceil(snapshot.offsetWidth);
    const height = Math.ceil(snapshot.offsetHeight);
    const issue = markdownImageIssue(width, height, scale);
    if (issue) throw new Error(issue);
    const { default: html2canvas } = await import('html2canvas');
    const canvas = await html2canvas(snapshot, { width, height, backgroundColor: null, scale, logging: false, imageTimeout: 5000 });
    // html2canvas omits box shadows. Paint the card shadow, then restore its rendered pixels.
    const card = snapshot.querySelector('.markdown-export-card');
    const style = getComputedStyle(card);
    if (style.boxShadow !== 'none') {
      const x = card.offsetLeft * scale;
      const y = card.offsetTop * scale;
      const cardWidth = card.offsetWidth * scale;
      const cardHeight = card.offsetHeight * scale;
      const cardCanvas = document.createElement('canvas');
      cardCanvas.width = cardWidth;
      cardCanvas.height = cardHeight;
      cardCanvas.getContext('2d').drawImage(canvas, x, y, cardWidth, cardHeight, 0, 0, cardWidth, cardHeight);
      const ctx = canvas.getContext('2d');
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = style.backgroundColor;
      ctx.shadowColor = 'rgba(0,0,0,0.22)';
      ctx.shadowBlur = 24 * scale;
      ctx.shadowOffsetY = 8 * scale;
      ctx.beginPath();
      ctx.roundRect(x, y, cardWidth, cardHeight, 12 * scale);
      ctx.fill();
      ctx.restore();
      // Clip rounded corners so a transparent export retains its alpha outside the card.
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.beginPath();
      ctx.roundRect(x, y, cardWidth, cardHeight, 12 * scale);
      ctx.clip();
      ctx.drawImage(cardCanvas, x, y);
      ctx.restore();
      cardCanvas.width = cardCanvas.height = 0;
    }
    return canvas;
  } finally { host.remove(); }
}

export function markdownCanvasPng(canvas) {
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Could not create the image. Try a lower scale.')), 'image/png'));
}

export async function markdownCanvasPdf(canvas, scale) {
  const { jsPDF } = await import('jspdf');
  const width = canvas.width / scale;
  const height = canvas.height / scale;
  const pdf = new jsPDF({ unit: 'px', format: [width, height], orientation: width > height ? 'landscape' : 'portrait', hotfixes: ['px_scaling'], compress: true });
  pdf.addImage(canvas, 'PNG', 0, 0, width, height);
  return pdf.output('blob');
}
