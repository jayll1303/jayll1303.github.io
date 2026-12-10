import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { hashInputLimit, hashText } from './sha256.js';

test('SHA-256 matches standard vectors, empty text and the requested example', async () => {
  for (const [input, expected] of [
    ['', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'],
    ['abc', 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'],
    ['5673353983859248', '93b0680a289d46faa56b830db7565deddbc320ee62d5a5b5f4a2393cf295ceb8'],
  ]) {
    const hash = await hashText(input);
    assert.equal(hash.fullHash, expected);
    assert.equal(hash.shortHash, expected.slice(0, 16));
    assert.equal(hash.byteLength, input.length);
  }
});

test('SHA-256 matches printf without trimming, numeric conversion or an added newline', async () => {
  for (const input of ['0005673353983859248', '9007199254740993', ' text ', 'text\n', 'text\r\n', 'text\t', "a'b\\c", '\0']) {
    const expected = createHash('sha256').update(input, 'utf8').digest('hex');
    const hash = await hashText(input);
    assert.equal(hash.fullHash, expected);
    assert.equal(hash.shortHash, expected.slice(0, 16));
    assert.match(hash.shortHash, /^[0-9a-f]{16}$/);
  }
  assert.notEqual((await hashText('text')).shortHash, (await hashText('text\n')).shortHash);
});

test('SHA-256 encodes Unicode as UTF-8 without normalization', async () => {
  for (const input of ['Tiếng Việt 日本語 😀', '\u00e9', 'e\u0301', '\u200b']) {
    const hash = await hashText(input);
    assert.equal(hash.fullHash, createHash('sha256').update(input, 'utf8').digest('hex'));
    assert.equal(hash.byteLength, Buffer.byteLength(input, 'utf8'));
  }
  assert.notEqual((await hashText('\u00e9')).fullHash, (await hashText('e\u0301')).fullHash);
});

test('SHA-256 bounds input and rejects nonstrings without silently truncating', async () => {
  const input = 'a'.repeat(hashInputLimit);
  assert.equal((await hashText(input)).fullHash, createHash('sha256').update(input).digest('hex'));
  await assert.rejects(hashText(input + 'a'), /100,000 characters/);
  for (const value of [null, undefined, 5673353983859248, {}, []]) {
    await assert.rejects(hashText(value), /text as a string/);
  }
});
