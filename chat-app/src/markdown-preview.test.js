import test from 'node:test';
import assert from 'node:assert/strict';
import { markdownFilename, markdownImageIssue, markdownIssue, markdownToHtml, pdfFilename, MAX_MARKDOWN_LENGTH, MAX_MARKDOWN_LINES } from './markdown-preview.js';

test('renders common GitHub-flavoured Markdown including tables and fenced code', () => {
  const html = markdownToHtml('# Hello\n\n| Name | Value |\n| --- | ---: |\n| Jay | **42** |\n\n```js\nconst ready = true;\n```');
  assert.match(html, /<h1[^>]*>Hello<\/h1>/);
  assert.match(html, /<table>/);
  assert.match(html, /<th>Name<\/th>/);
  assert.match(html, /<td[^>]*><strong>42<\/strong><\/td>/);
  assert.match(html, /<pre><code class="language-js">/);
});

test('supports GFM task lists and links while preserving Markdown paragraph breaks', () => {
  const html = markdownToHtml('- [x] Done\n- [ ] Next\n\n[Portfolio](https://example.com)\nsecond line');
  assert.match(html, /type="checkbox"/);
  assert.match(html, /href="https:\/\/example\.com"/);
  assert.match(html, /Portfolio<\/a>\nsecond line/);
});

test('guards the preview budget and creates useful download names', () => {
  assert.equal(markdownIssue('x'.repeat(MAX_MARKDOWN_LENGTH)), '');
  assert.match(markdownIssue('x'.repeat(MAX_MARKDOWN_LENGTH + 1)), /50,000/);
  assert.equal(markdownFilename('# Weekly report: 10/10'), 'Weekly-report-10-10.png');
  assert.equal(pdfFilename('# Weekly report: 10/10'), 'Weekly-report-10-10.pdf');
  assert.equal(markdownIssue(Array(MAX_MARKDOWN_LINES).fill('a').join('\n')), '');
  assert.match(markdownIssue('\n'.repeat(MAX_MARKDOWN_LINES)), /1,500/);
  assert.throws(() => markdownToHtml('x'.repeat(MAX_MARKDOWN_LENGTH + 1)), /50,000/);
  assert.equal(markdownImageIssue(1200, 5000, 2), '');
  assert.match(markdownImageIssue(1200, 5001, 2), /too large/);
  assert.match(markdownImageIssue(860, 17000, 1), /too large/);
  assert.match(markdownImageIssue(0, 100, 1), /not ready/);
});

test('keeps raw markup literal and replaces image resources with explicit links', () => {
  const html = markdownToHtml('<img src="https://example.com/private" onerror="alert(1)">\n\n![A photo](https://example.com/image.png)\n\n| A | B |\n|---|---|\n| line<br>two | x<sup>2</sup> |');
  assert.doesNotMatch(html, /<img\b/i);
  assert.match(html, /&lt;img/);
  assert.match(html, /\[Image: A photo\]/);
  assert.match(html, /line<br>two/);
  assert.match(html, /x<sup>2<\/sup>/);
});
