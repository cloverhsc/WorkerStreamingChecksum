/// <reference lib="webworker" />

import { createSHA256 } from 'hash-wasm';

import type { HashWorkerRequest, HashWorkerResponse } from './worker-types';

addEventListener('message', async (event: MessageEvent<HashWorkerRequest>) => {
  const { file } = event.data;
  const total = file.size;
  let loaded = 0;
  const started = performance.now();

  try {
    const hasher = await createSHA256();
    hasher.init();

    const reader = file.stream().getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      hasher.update(value);
      loaded += value.byteLength;
      postMessage({ type: 'progress', loaded, total } satisfies HashWorkerResponse);
    }

    postMessage({
      type: 'done',
      checksum: hasher.digest('hex'),
      elapsedMs: performance.now() - started,
    } satisfies HashWorkerResponse);
  } catch (err) {
    postMessage({
      type: 'error',
      message: err instanceof Error ? err.message : String(err),
    } satisfies HashWorkerResponse);
  }
});
