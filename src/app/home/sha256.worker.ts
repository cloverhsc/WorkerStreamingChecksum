/// <reference lib="webworker" />

import type { HashWorkerRequest, HashWorkerResponse } from './worker-types';

addEventListener('message', async (event: MessageEvent<HashWorkerRequest>) => {
  const { file } = event.data;
  const total = file.size;
  const chunks: Uint8Array[] = [];
  let loaded = 0;
  const started = performance.now();

  try {
    const reader = file.stream().getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      loaded += value.byteLength;
      postMessage({ type: 'progress', loaded, total } satisfies HashWorkerResponse);
    }

    const merged = new Uint8Array(loaded);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }

    const hashBuffer = await crypto.subtle.digest('SHA-256', merged);
    const hex = Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');

    postMessage({
      type: 'done',
      checksum: hex,
      elapsedMs: performance.now() - started,
    } satisfies HashWorkerResponse);
  } catch (err) {
    postMessage({
      type: 'error',
      message: err instanceof Error ? err.message : String(err),
    } satisfies HashWorkerResponse);
  }
});
