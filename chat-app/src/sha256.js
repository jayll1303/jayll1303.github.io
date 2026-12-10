export const hashInputLimit = 100_000;

export async function hashText(value) {
  if (typeof value !== 'string') throw new TypeError('Enter text as a string.');
  if (value.length > hashInputLimit) throw new RangeError('Use at most 100,000 characters.');
  if (!globalThis.crypto?.subtle) throw new Error('SHA-256 requires HTTPS or localhost in a browser with Web Crypto support.');

  const bytes = new TextEncoder().encode(value);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  const fullHash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  return { fullHash, shortHash: fullHash.slice(0, 16), byteLength: bytes.length };
}
