import test from 'node:test';
import assert from 'node:assert/strict';
import { backgroundPadding, imageBackground, resizeBackground, codeIssue, highlightedLines, imageFilename, imageSizeIssue, renderCodeImage, wrapCodeLines } from './code-image.js';
import { defaultImageOptions, languages, MAX_CODE_LENGTH, MAX_CODE_LINES } from './code-image-presets.js';

const textOf = lines => lines.map(tokens => tokens.map(token => token.text).join('')).join('\n');
const mockCanvas = () => {
  const labels = [];
  const context = {
    measureText: text => ({ width: Array.from(text).length * 12 }),
    scale() {}, save() {}, restore() {}, beginPath() {}, roundRect() {}, fill() {}, arc() {},
    fillText(text) { labels.push(text); }
  };
  return { width: 0, height: 0, getContext: () => context, context, labels };
};

test('highlighting keeps literal markup, entities, Unicode and blank lines in every grammar', () => {
  const source = '<span class="hljs-keyword">&amp; \'你好 👩‍💻 Tiếng Việt\'</span>\n\nconst n = 42;\n';
  for (const [language] of languages) assert.equal(textOf(highlightedLines(source, language)), source, language);
});

test('highlighting normalizes CRLF, tabs and preserves multiline token color', () => {
  const lines = highlightedLines('/* first\r\n\tsecond */\r\nconst value = "<&>";', 'javascript');
  assert.equal(textOf(lines), '/* first\n  second */\nconst value = "<&>";');
  assert.match(lines[0][0].kind, /comment/);
  assert.match(lines[1][0].kind, /comment/);
  assert.ok(lines[2].some(token => /string/.test(token.kind)));
  assert.equal(textOf(highlightedLines('a\tb\t\tvalue', 'text')), 'a b   value');
});

test('wrapping preserves source text, colors and line numbers without splitting graphemes', () => {
  const lines = [[{ text: 'abc👩‍💻éxyz', kind: 'string' }], [], [{ text: 'ok', kind: 'keyword' }]];
  const measure = text => Array.from(new Intl.Segmenter().segment(text)).length;
  const rows = wrapCodeLines(lines, 4, measure);
  assert.deepEqual(rows.map(row => row.number), [1, null, 2, 3]);
  assert.equal(rows.slice(0, 2).flatMap(row => row.tokens.map(token => token.text)).join(''), lines[0][0].text);
  assert.equal(rows[0].tokens[0].text, 'abc👩‍💻');
  assert.ok(rows.flatMap(row => row.tokens).every(token => token.x + measure(token.text) <= 4));
  assert.ok(rows[1].tokens.every(token => token.kind === 'string'));
});

test('code and image budgets reject oversized allocations while accepting boundary values', () => {
  assert.match(codeIssue(' \n\t'), /Paste/);
  assert.equal(codeIssue('x'.repeat(MAX_CODE_LENGTH)), '');
  assert.match(codeIssue('x'.repeat(MAX_CODE_LENGTH + 1)), /20,000/);
  assert.equal(codeIssue(Array(MAX_CODE_LINES).fill('x').join('\n')), '');
  assert.match(codeIssue(Array(MAX_CODE_LINES + 1).fill('x').join('\n')), /400/);
  assert.equal(imageSizeIssue(1200, 5000, 2), '');
  assert.match(imageSizeIssue(1200, 5001, 2), /too large/);
  assert.match(imageSizeIssue(560, 5500, 3), /too large/);
});

test('PNG filenames keep useful titles while excluding path components and reserved punctuation', () => {
  assert.equal(imageFilename('hello.js'), 'hello.js.png');
  assert.equal(imageFilename(''), 'code.png');
  assert.doesNotMatch(imageFilename('../../my:file?<test>'), /[\\/:*?"<>|]/);
  assert.equal(imageFilename('你好.py'), '你好.py.png');
  assert.equal(imageFilename('e\u0301.py'), 'e\u0301.py.png');
  assert.equal(imageFilename('a'.repeat(78) + '\u{1d4e7}'), 'a'.repeat(78) + '\u{1d4e7}.png');
  assert.equal(imageFilename('a'.repeat(79) + '\u{1d4e7}'), 'a'.repeat(79) + '.png');
});

test('canvas title truncation fits the header without splitting Unicode graphemes', () => {
  const canvas = mockCanvas();
  const options = { ...defaultImageOptions, width: 560, padding: 64, background: 'transparent', title: '👩‍💻'.repeat(12) };
  renderCodeImage(canvas, 'const value = 1;', options);
  assert.match(canvas.labels[0], /^(?:👩‍💻)+…$/u);
  assert.ok(canvas.context.measureText(canvas.labels[0]).width <= options.width - options.padding * 2 - 200);
});

test('canvas exports keep shadows proportional and reject excessive dimensions before allocating pixels', () => {
  const options = { ...defaultImageOptions, background: 'transparent' };
  for (const scale of [1, 2, 3]) {
    const canvas = mockCanvas();
    const result = renderCodeImage(canvas, 'const value = 1;', options, scale);
    assert.equal(canvas.width, result.width * scale);
    assert.equal(canvas.height, result.height * scale);
    assert.equal(canvas.context.shadowBlur, 20 * scale);
    assert.equal(canvas.context.shadowOffsetY, 8 * scale);
  }
  const canvas = mockCanvas();
  assert.throws(() => renderCodeImage(canvas, 'x'.repeat(MAX_CODE_LENGTH), { ...options, width: 560, fontSize: 20, padding: 64 }, 3), /too large/);
  assert.equal(canvas.width, 0);
  assert.equal(canvas.height, 0);
});


test('background handles resize either axis and clamp while preserving the code window', () => {
  const original = { ...defaultImageOptions };
  for (const [direction, dx, dy, expected] of [
    ['e', 30, 80, { x: 78, y: 48 }], ['w', -30, 80, { x: 78, y: 48 }],
    ['n', 90, -20, { x: 48, y: 68 }], ['s', 90, 20, { x: 48, y: 68 }],
    ['se', 30, 20, { x: 78, y: 68 }], ['nw', -30, -20, { x: 78, y: 68 }],
    ['ne', 30, -20, { x: 78, y: 68 }], ['sw', -30, 20, { x: 78, y: 68 }],
    ['se', -1000, -1000, { x: 0, y: 0 }], ['se', 1000, 1000, { x: 240, y: 240 }]
  ]) {
    const resized = resizeBackground(original, direction, dx, dy);
    assert.deepEqual(backgroundPadding(resized), expected, direction);
    assert.equal(resized.width - expected.x * 2, original.width - original.padding * 2);
  }
  assert.deepEqual(backgroundPadding(original), { x: 48, y: 48 });
});

test('resized background keeps wrapping and editor geometry in sync with every PNG scale', () => {
  const original = { ...defaultImageOptions, background: 'transparent', lineNumbers: true };
  const code = 'x'.repeat(200);
  const before = renderCodeImage(mockCanvas(), code, original);
  const resized = resizeBackground(original, 'se', 37, 23);
  for (const scale of [1, 2, 3]) {
    const canvas = mockCanvas();
    const after = renderCodeImage(canvas, code, resized, scale);
    assert.equal(after.width, before.width + 74);
    assert.equal(after.height, before.height + 46);
    assert.equal(after.rows, before.rows);
    assert.equal(after.editor.left, before.editor.left + 37);
    assert.equal(after.editor.top, before.editor.top + 23);
    assert.equal(after.editor.width, before.editor.width);
    assert.equal(after.editor.height, before.editor.height);
    assert.equal(canvas.width, after.width * scale);
    assert.equal(canvas.height, after.height * scale);
  }
});

test('empty inline preview remains editable while exports and oversized whitespace are rejected', () => {
  const options = { ...defaultImageOptions, background: 'transparent' };
  const empty = renderCodeImage(mockCanvas(), '', options, 1, { allowEmpty: true });
  assert.ok(empty.editor.width > 0);
  assert.equal(empty.rows, 1);
  assert.throws(() => renderCodeImage(mockCanvas(), '', options), /Paste/);
  assert.throws(() => renderCodeImage(mockCanvas(), ' '.repeat(MAX_CODE_LENGTH + 1), options, 1, { allowEmpty: true }), /20,000/);
  assert.throws(() => renderCodeImage(mockCanvas(), '\n'.repeat(MAX_CODE_LINES), options, 1, { allowEmpty: true }), /400/);
});

test('custom gradients validate color stops and use identical colors in exported pixels', () => {
  const colors = ['#abcdef', '#123456', '#789abc'];
  const options = { ...defaultImageOptions, background: 'custom', backgroundColors: colors };
  assert.deepEqual(imageBackground(options).colors, colors);
  for (const backgroundColors of [null, ['red', '#123456', '#789abc'], ['#ffffff'], ['#ffffff', '#123456', 'url(x)']]) {
    assert.equal(imageBackground({ ...options, backgroundColors }).id, 'dusk');
  }
  for (const scale of [1, 3]) {
    const canvas = mockCanvas();
    const stops = [];
    canvas.context.createLinearGradient = () => ({ addColorStop: (offset, color) => stops.push([offset, color]) });
    canvas.context.fillRect = () => {};
    renderCodeImage(canvas, 'const value = 1;', options, scale);
    assert.deepEqual(stops, [[0, colors[0]], [0.5, colors[1]], [1, colors[2]]]);
  }
});

test('title and window click targets follow resized image geometry and header visibility', () => {
  const options = { ...defaultImageOptions, paddingX: 80, paddingY: 32, background: 'transparent' };
  const result = renderCodeImage(mockCanvas(), 'const value = 1;', options);
  assert.equal(result.card.left, 80);
  assert.equal(result.card.top, 32);
  assert.equal(result.title.left + result.title.width / 2, options.width / 2);
  assert.equal(result.title.top + result.title.height / 2, 32 + 26);
  assert.ok(result.editor.top > result.title.top + result.title.height);
  assert.equal(renderCodeImage(mockCanvas(), 'x', { ...options, windowHeader: false }).title, null);
});
