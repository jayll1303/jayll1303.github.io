export const tools = [
  { id: 'json', title: 'JSON Beautify', description: 'Format or minify JSON as you type.' },
  { id: 'string', title: 'String Escape / Unescape', description: 'Escape and unescape text using JSON, HTML or URL encoding.' },
  { id: 'timestamp', title: 'Timestamp Converter', description: 'Convert Unix timestamps and ISO date-time values.' },
  { id: 'diff', title: 'Diff Checker', description: 'Compare two text drafts and see what changed.' },
  { id: 'sha256', title: 'SHA-256 Hash', description: 'Generate a SHA-256 hash from UTF-8 text. Copy the first 16 hex characters or the full digest, like shasum -a 256 or sha256sum and cut -c1-16.' },
  { id: 'prompt-forge', title: 'Prompt Forge', description: 'Build reusable prompt templates with variables, live preview and JSON import/export.' },
  { id: 'code-image', title: 'Code to Image', description: 'Create and export beautiful code screenshots with syntax highlighting, themes and backgrounds, inspired by Ray.so and Carbon.' },
  { id: 'markdown-preview', title: 'Markdown Preview', description: 'Render Markdown tables and documents, then copy or download a styled PNG or PDF.' }
];

export const defaultTool = tools[0].id;
export function toolFor(id) { return tools.find(tool => tool.id === id) || tools[0]; }
