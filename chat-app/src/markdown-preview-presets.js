export const MAX_MARKDOWN_LENGTH = 50000;
export const MAX_MARKDOWN_LINES = 1500;
export const markdownExample = `| Tool | What it does | Status |
| :--- | :--- | :---: |
| **Markdown Preview** | Turn a table into a shareable image | Ready |
| Code to Image | Give code a little room to shine | Ready |
| Prompt Forge | Keep your best prompts close | Ready |`;
export const defaultMarkdownOptions = { background: 'dusk', theme: 'paper', width: 860, padding: 48, fontSize: 16, scale: 2, shadow: true };
export const markdownThemes = {
  paper: { label: 'Paper', background: '#ffffff', ink: '#24292f', muted: '#57606a', line: '#d0d7de', soft: '#f6f8fa', accent: '#0969da' },
  midnight: { label: 'Midnight', background: '#161b26', ink: '#e5e9f0', muted: '#a4aec1', line: '#414c61', soft: '#222b3b', accent: '#8fcfff' }
};
