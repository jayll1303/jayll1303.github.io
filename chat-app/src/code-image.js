import hljs from 'highlight.js/lib/core';
import javascript from 'highlight.js/lib/languages/javascript';
import typescript from 'highlight.js/lib/languages/typescript';
import python from 'highlight.js/lib/languages/python';
import xml from 'highlight.js/lib/languages/xml';
import css from 'highlight.js/lib/languages/css';
import json from 'highlight.js/lib/languages/json';
import bash from 'highlight.js/lib/languages/bash';
import sql from 'highlight.js/lib/languages/sql';
import markdown from 'highlight.js/lib/languages/markdown';
import { backgrounds, MAX_CODE_LENGTH, MAX_CODE_LINES, themes } from './code-image-presets.js';

const grammars = { javascript, typescript, python, xml, css, json, bash, sql, markdown };
Object.entries(grammars).forEach(([name, grammar]) => hljs.registerLanguage(name, grammar));

const MAX_IMAGE_EDGE = 16384;
const MAX_IMAGE_PIXELS = 24000000;

const entities = { amp: '&', lt: '<', gt: '>', quot: '"', '#x27': "'" };
const decode = value => value.replace(/&(amp|lt|gt|quot|#x27);/g, (_, key) => entities[key]);

export function codeIssue(code, { allowEmpty = false } = {}) {
  if (code.length > MAX_CODE_LENGTH) return 'Use up to 20,000 characters per image.';
  if (code.split(/\r\n?|\n/).length > MAX_CODE_LINES) return 'Use up to 400 lines per image.';
  if (!allowEmpty && !code.trim()) return 'Paste some code to create an image.';
  return '';
}

// Only parse the span markup emitted by highlight.js. Source markup stays literal text.
export function highlightedLines(code, language) {
  const normalized = code.replace(/\r\n?/g, '\n').split('\n').map(line => {
    let column = 0;
    return Array.from(line, character => {
      const text = character === '\t' ? ' '.repeat(2 - column % 2) : character;
      column += text.length;
      return text;
    }).join('');
  }).join('\n');
  const html = grammars[language] ? hljs.highlight(normalized, { language, ignoreIllegals: true }).value : null;
  if (html === null) return normalized.split('\n').map(text => [{ text, kind: '' }]);
  const lines = [[]];
  const stack = [];
  for (const match of html.matchAll(/<span class="([^"]*)">|<\/span>|([^<]+)/g)) {
    if (match[1] !== undefined) stack.push(match[1].replaceAll('hljs-', ''));
    else if (match[0] === '</span>') stack.pop();
    else {
      const parts = decode(match[2]).split('\n');
      parts.forEach((text, index) => {
        if (index) lines.push([]);
        if (text) lines.at(-1).push({ text, kind: stack.join(' ') });
      });
    }
  }
  return lines;
}

function tokenColor(kind, theme) {
  if (/comment|quote/.test(kind)) return theme.comment;
  if (/string|regexp/.test(kind)) return theme.string;
  if (/number|literal/.test(kind)) return theme.number;
  if (/keyword|built_in|selector|tag|meta/.test(kind)) return theme.keyword;
  if (/title|function/.test(kind)) return theme.title;
  if (/attr|property|variable|symbol|bullet/.test(kind)) return theme.attr;
  return theme.foreground;
}

const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
const graphemes = text => segmenter ? Array.from(segmenter.segment(text), item => item.segment) : Array.from(text);

export function wrapCodeLines(lines, maxWidth, measure) {
  const rows = [];
  lines.forEach((tokens, index) => {
    let row = { number: index + 1, tokens: [] };
    let used = 0;
    for (const token of tokens) {
      const fullWidth = measure(token.text);
      if (used + fullWidth <= maxWidth) {
        row.tokens.push({ ...token, x: used });
        used += fullWidth;
        continue;
      }
      let text = '';
      let x = used;
      for (const character of graphemes(token.text)) {
        const width = measure(character);
        if (used + width > maxWidth && used > 0) {
          if (text) row.tokens.push({ text, kind: token.kind, x });
          rows.push(row);
          row = { number: null, tokens: [] };
          used = 0;
          x = 0;
          text = '';
        }
        text += character;
        used += width;
      }
      if (text) row.tokens.push({ text, kind: token.kind, x });
    }
    rows.push(row);
  });
  return rows;
}

export function imageSizeIssue(width, height, scale) {
  if (width * scale > MAX_IMAGE_EDGE || height * scale > MAX_IMAGE_EDGE || width * height * scale * scale > MAX_IMAGE_PIXELS) {
    return 'This image is too large. Use a lower export scale, wider canvas or shorter snippet.';
  }
  return '';
}

export function imageFilename(title) {
  const characters = graphemes(title.replace(/[^\p{L}\p{N}\p{M}._-]+/gu, '-').replace(/^[.-]+|[.-]+$/g, ''));
  while (characters.join('').length > 80) characters.pop();
  return (characters.join('') || 'code') + '.png';
}

export const MAX_BACKGROUND_PADDING = 240;
export function backgroundPadding(options) {
  return { x: options.paddingX ?? options.padding, y: options.paddingY ?? options.padding };
}

export function imageBackground(options) {
  if (options.background === 'custom' && Array.isArray(options.backgroundColors) && options.backgroundColors.length === 3 && options.backgroundColors.every(color => /^#[0-9a-f]{6}$/i.test(color))) {
    return { id: 'custom', label: 'Custom', colors: options.backgroundColors, css: `linear-gradient(135deg, ${options.backgroundColors.join(', ')})` };
  }
  return backgrounds.find(item => item.id === options.background) || backgrounds[0];
}

// Keep the code window's width fixed while the surrounding background is resized.
export function resizeBackground(options, direction, dx, dy) {
  const padding = backgroundPadding(options);
  const clamp = value => Math.max(0, Math.min(MAX_BACKGROUND_PADDING, Math.round(value)));
  const x = clamp(padding.x + (direction.includes('e') ? dx : direction.includes('w') ? -dx : 0));
  const y = clamp(padding.y + (direction.includes('s') ? dy : direction.includes('n') ? -dy : 0));
  return { ...options, paddingX: x, paddingY: y, width: options.width + 2 * (x - padding.x) };
}

export function renderCodeImage(canvas, code, options, scale = 1, { allowEmpty = false } = {}) {
  const issue = codeIssue(code, { allowEmpty });
  if (issue) throw new Error(issue);
  const theme = themes[options.theme] || themes.midnight;
  const background = imageBackground(options);
  const width = options.width;
  const { x: insetX, y: insetY } = backgroundPadding(options);
  const cardWidth = width - insetX * 2;
  const innerPadding = 24;
  const lineHeight = Math.round(options.fontSize * 1.65);
  const headerHeight = options.windowHeader ? 52 : 12;
  const font = options.fontSize + 'px Consolas, "Liberation Mono", Menlo, monospace';
  let ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is unavailable in this browser.');
  ctx.font = font;
  ctx.fontKerning = 'none';
  const lines = highlightedLines(code, options.language);
  const gutter = options.lineNumbers ? ctx.measureText(String(lines.length)).width + 20 : 0;
  const rows = wrapCodeLines(lines, cardWidth - innerPadding * 2 - gutter, text => ctx.measureText(text).width);
  const cardHeight = headerHeight + innerPadding * 2 + rows.length * lineHeight;
  const height = Math.ceil(cardHeight + insetY * 2);
  const sizeIssue = imageSizeIssue(width, height, scale);
  if (sizeIssue) throw new Error(sizeIssue);
  canvas.width = width * scale;
  canvas.height = height * scale;
  ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  if (background.colors) {
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    background.colors.forEach((color, index) => gradient.addColorStop(index / (background.colors.length - 1), color));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.save();
  if (options.shadow) {
    ctx.shadowColor = '#00000050';
    ctx.shadowBlur = 20 * scale;
    ctx.shadowOffsetY = 8 * scale;
  }
  ctx.fillStyle = theme.background;
  ctx.beginPath();
  ctx.roundRect(insetX, insetY, cardWidth, cardHeight, 12);
  ctx.fill();
  ctx.restore();
  if (options.windowHeader) {
    ['#ff6059', '#ffbd2e', '#28c840'].forEach((color, index) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(insetX + innerPadding + index * 18, insetY + 26, 5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = theme.muted;
    ctx.font = '12px Arial, Helvetica, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const titleWidth = Math.max(0, cardWidth - 200);
    let title = options.title;
    if (ctx.measureText(title).width > titleWidth) {
      const characters = graphemes(title);
      while (characters.length && ctx.measureText(characters.join('') + '…').width > titleWidth) characters.pop();
      title = characters.join('') + '…';
    }
    ctx.fillText(title, insetX + cardWidth / 2, insetY + 26);
  }
  ctx.font = font;
  ctx.fontKerning = 'none';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  rows.forEach((row, index) => {
    const y = insetY + headerHeight + innerPadding + index * lineHeight + lineHeight / 2;
    if (options.lineNumbers && row.number !== null) {
      ctx.fillStyle = theme.muted;
      ctx.textAlign = 'right';
      ctx.fillText(String(row.number), insetX + innerPadding + gutter - 20, y);
      ctx.textAlign = 'left';
    }
    row.tokens.forEach(token => {
      ctx.fillStyle = tokenColor(token.kind, theme);
      ctx.fillText(token.text, insetX + innerPadding + gutter + token.x, y);
    });
  });
  return { width, height, rows: rows.length,
    card: { left: insetX, top: insetY, width: cardWidth, height: cardHeight },
    title: options.windowHeader ? { left: insetX + 100, top: insetY + 4, width: Math.max(40, cardWidth - 200), height: 44 } : null,
    editor: {
    left: insetX + innerPadding + gutter, top: insetY + headerHeight + innerPadding,
    width: cardWidth - innerPadding * 2 - gutter, height: rows.length * lineHeight + 2,
    fontSize: options.fontSize, lineHeight
  } };
}

export function canvasPng(canvas) {
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Could not create the PNG. Try a smaller image.')), 'image/png'));
}
