export const tools = [
  { id: 'json', symbol: '{ }', title: 'JSON Beautify', description: 'Format or minify JSON as you type.' },
  { id: 'string', symbol: '\\n', title: 'String Escape / Unescape', description: 'Escape and unescape text using JSON, HTML or URL encoding.' },
  { id: 'timestamp', symbol: '01:23', title: 'Timestamp Converter', description: 'Convert Unix timestamps and ISO date-time values.' },
  { id: 'diff', symbol: '±', title: 'Diff Checker', description: 'Compare two text drafts and see what changed.' },
  { id: 'sha256', symbol: '#', title: 'SHA-256 Hash', summary: 'Hash UTF-8 text and copy a short or full digest.', description: 'Generate a SHA-256 hash from UTF-8 text. Copy the first 16 hex characters or the full digest, like shasum -a 256 or sha256sum and cut -c1-16.' },
  { id: 'prompt-forge', symbol: '{{ }}', title: 'Prompt Forge', description: 'Build reusable prompt templates with variables, live preview and JSON import/export.' },
  { id: 'code-image', symbol: '</>', title: 'Code to Image', summary: 'Export syntax-highlighted code as an image.', description: 'Create and export beautiful code screenshots with syntax highlighting, themes and backgrounds, inspired by Ray.so and Carbon.' },
  { id: 'image-text', symbol: 'Aa', title: 'Image Text Editor', description: 'Add and position text (including Vietnamese) on an image, then copy it or download a PNG.' },
  { id: 'markdown-preview', symbol: 'M↓', title: 'Markdown Preview', description: 'Render Markdown tables and documents, then copy or download a styled PNG or PDF.' }
];

const collection = { id: '', title: 'Tools' };
export function toolFor(id) { return tools.find(tool => tool.id === id) || collection; }
