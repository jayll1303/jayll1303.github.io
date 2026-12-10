export const languages = [
  ['javascript', 'JavaScript / JSX'], ['typescript', 'TypeScript / TSX'], ['python', 'Python'],
  ['xml', 'HTML / XML'], ['css', 'CSS'], ['json', 'JSON'], ['bash', 'Shell'],
  ['sql', 'SQL'], ['markdown', 'Markdown'], ['text', 'Plain text']
];
export const themes = {
  midnight: { label: 'Midnight', background: '#161b26', foreground: '#e5e9f0', muted: '#a4aec1', keyword: '#c4a7ff', string: '#a7dfb5', number: '#ffc48c', title: '#8fcfff', attr: '#f1c781', comment: '#98a4b8' },
  dracula: { label: 'Dracula', background: '#282a36', foreground: '#f8f8f2', muted: '#a5abc6', keyword: '#ff79c6', string: '#f1fa8c', number: '#bd93f9', title: '#8be9fd', attr: '#50fa7b', comment: '#a5abc6' },
  monokai: { label: 'Monokai', background: '#272822', foreground: '#f8f8f2', muted: '#b1b1a5', keyword: '#ff80aa', string: '#e6db74', number: '#c5a3ff', title: '#a6e22e', attr: '#9ce3f1', comment: '#b1b1a5' },
  paper: { label: 'Paper', background: '#ffffff', foreground: '#24292f', muted: '#687078', keyword: '#a62664', string: '#267044', number: '#9a4b00', title: '#0550ae', attr: '#7440a0', comment: '#687078' }
};
export const backgrounds = [
  { id: 'dusk', label: 'Dusk', colors: ['#f3b8a4', '#c4a9ee', '#879cdd'], css: 'linear-gradient(135deg, #f3b8a4, #c4a9ee 50%, #879cdd)' },
  { id: 'ocean', label: 'Ocean', colors: ['#8de4dd', '#70bce0', '#778bd3'], css: 'linear-gradient(135deg, #8de4dd, #70bce0 50%, #778bd3)' },
  { id: 'ember', label: 'Ember', colors: ['#f4cf99', '#ee9b82', '#d47792'], css: 'linear-gradient(135deg, #f4cf99, #ee9b82 50%, #d47792)' },
  { id: 'moss', label: 'Moss', colors: ['#d8e4b1', '#a4c6aa', '#78a9a3'], css: 'linear-gradient(135deg, #d8e4b1, #a4c6aa 50%, #78a9a3)' },
  { id: 'slate', label: 'Slate', colors: ['#343d50', '#252d3d', '#161d2b'], css: 'linear-gradient(135deg, #343d50, #252d3d 50%, #161d2b)' },
  { id: 'transparent', label: 'Transparent', colors: null }
];
export const MAX_CODE_LENGTH = 20000;
export const MAX_CODE_LINES = 400;
export const codeExample = `// A little code, ready to share.
async function sayHello(name) {
  const message = \`Hello, \${name}!\`;

  return {
    message,
    ready: true,
  };
}

await sayHello("world");`;
export const defaultImageOptions = {
  language: 'javascript', theme: 'midnight', background: 'dusk', title: 'hello.js',
  width: 720, padding: 48, fontSize: 16, scale: 2, lineNumbers: false, shadow: true, windowHeader: true
};
