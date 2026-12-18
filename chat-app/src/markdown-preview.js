import { exceedsCanvasBudget } from './canvas-exporter.js';
import { Marked } from 'marked';
import { backgrounds } from './code-image-presets.js';
import { MAX_MARKDOWN_LENGTH, MAX_MARKDOWN_LINES, markdownThemes } from './markdown-preview-presets.js';
export { MAX_MARKDOWN_LENGTH, MAX_MARKDOWN_LINES } from './markdown-preview-presets.js';

const escapeHtml = value => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const parser = new Marked({
  gfm: true, breaks: false, async: false,
  renderer: {
    // Allow simple table-cell formatting; other raw HTML stays literal and cannot fetch resources.
    html({ text }) { return /^<\/?(?:br\s*\/?|sub|sup|kbd|mark)>$/i.test(text.trim()) ? text : escapeHtml(text); },
    image({ href, text }) { return `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">[Image: ${escapeHtml(text || 'open image')}]</a>`; },
    link({ href, title, tokens }) {
      return `<a href="${escapeHtml(href)}"${title ? ` title="${escapeHtml(title)}"` : ''} target="_blank" rel="noopener noreferrer">${this.parser.parseInline(tokens)}</a>`;
    }
  }
});

export function markdownIssue(markdown, { allowEmpty = true } = {}) {
  if (markdown.length > MAX_MARKDOWN_LENGTH) return 'Use up to 50,000 characters per preview.';
  if (markdown.split(/\r\n?|\n/).length > MAX_MARKDOWN_LINES) return 'Use up to 1,500 lines per preview.';
  if (!allowEmpty && !markdown.trim()) return 'Paste some Markdown to create a preview.';
  return '';
}

export function markdownToHtml(markdown) {
  const issue = markdownIssue(markdown);
  if (issue) throw new Error(issue);
  return parser.parse(markdown);
}

export function sanitizeMarkdownHtml(html, purify) {
  return purify.sanitize(html, {
    ALLOWED_TAGS: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'br', 'hr', 'sub', 'sup', 'kbd', 'mark', 'strong', 'em', 'del', 'a', 'blockquote', 'ul', 'ol', 'li', 'pre', 'code', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'input'],
    ALLOWED_ATTR: ['href', 'title', 'target', 'rel', 'align', 'start', 'type', 'checked', 'disabled'],
    ALLOW_DATA_ATTR: false, ALLOW_ARIA_ATTR: false
  });
}

export function markdownFilename(markdown) {
  const heading = markdown.match(/^ {0,3}#\s+(.+?)(?:\s+#+\s*)?$/m)?.[1] || 'markdown-preview';
  const clean = heading.replace(/[`*_~]/g, '').replace(/[^\p{L}\p{N}._-]+/gu, '-').replace(/^[.-]+|[.-]+$/g, '');
  return `${Array.from(clean || 'markdown-preview').slice(0, 70).join('')}.png`;
}

export function pdfFilename(markdown) {
  return markdownFilename(markdown).replace(/\.png$/i, '.pdf');
}

export function markdownSurfaceStyle(options) {
  const theme = markdownThemes[options.theme] || markdownThemes.paper;
  const background = backgrounds.find(item => item.id === options.background) || backgrounds[0];
  return {
    width: `${options.width}px`, padding: `${options.padding}px`,
    background: background.css || 'transparent', fontSize: `${options.fontSize}px`,
    '--md-paper': theme.background, '--md-ink': theme.ink, '--md-muted': theme.muted,
    '--md-line': theme.line, '--md-soft': theme.soft, '--md-accent': theme.accent,
    '--md-shadow': options.shadow ? '0 8px 24px rgba(0,0,0,0.22)' : 'none'
  };
}

export function markdownImageIssue(width, height, scale) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0 || ![1, 2, 3].includes(scale)) return 'The preview is not ready yet.';
  if (exceedsCanvasBudget(width, height, scale)) {
    return 'This export is too large. Lower the scale, use a wider canvas or shorten the Markdown.';
  }
  return '';
}
