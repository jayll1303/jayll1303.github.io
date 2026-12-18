import test from 'node:test';
import assert from 'node:assert/strict';
import { CanvasExporter } from './canvas-exporter.js';

test('cancel before rendering prevents allocating a canvas', async () => {
  const exporter = new CanvasExporter(() => assert.fail('should not render'));
  await assert.rejects(exporter.encode(AbortSignal.abort()), { name: 'AbortError' });
});

test('cancel while rendering skips encoding and download', async () => {
  const controller = new AbortController();
  const { promise, resolve } = Promise.withResolvers();
  const exporter = new CanvasExporter(() => promise);
  const pending = exporter.download('image.png', controller.signal, () => assert.fail('should not encode'));
  controller.abort();
  resolve();
  await assert.rejects(pending, { name: 'AbortError' });
});

test('cancel during encoding prevents a stale clipboard or download payload', async () => {
  const controller = new AbortController();
  const exporter = new CanvasExporter(() => {});
  const pending = exporter.encode(controller.signal, async () => {
    controller.abort();
  });
  await assert.rejects(pending, { name: 'AbortError' });
});
