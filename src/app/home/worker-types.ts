export type HashWorkerRequest = { file: File };

export type HashWorkerResponse =
  | { type: 'progress'; loaded: number; total: number }
  | { type: 'done'; checksum: string; elapsedMs: number }
  | { type: 'error'; message: string };
