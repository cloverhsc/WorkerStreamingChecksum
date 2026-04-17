import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Signal,
  WritableSignal,
  computed,
  inject,
  signal,
} from '@angular/core';

import type { HashWorkerRequest, HashWorkerResponse } from './worker-types';

type Status = 'idle' | 'hashing' | 'done' | 'error';
type TabKey = 'crypto' | 'wasm';

interface HasherState {
  label: string;
  fileName: WritableSignal<string | null>;
  fileSize: WritableSignal<number>;
  loaded: WritableSignal<number>;
  checksum: WritableSignal<string | null>;
  error: WritableSignal<string | null>;
  status: WritableSignal<Status>;
  elapsedMs: WritableSignal<number | null>;
  progress: Signal<number>;
}

@Component({
  selector: 'app-home',
  imports: [NgTemplateOutlet],
  templateUrl: './home.html',
  styleUrl: './home.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {
  protected readonly activeTab = signal<TabKey>('crypto');

  protected readonly cryptoState = this.createState('crypto.subtle.digest');
  protected readonly wasmState = this.createState('hash-wasm (incremental)');

  private cryptoWorker: Worker | null = null;
  private wasmWorker: Worker | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.cryptoWorker?.terminate();
      this.wasmWorker?.terminate();
    });
  }

  protected state(kind: TabKey): HasherState {
    return kind === 'crypto' ? this.cryptoState : this.wasmState;
  }

  protected isHashing(kind: TabKey): boolean {
    return this.state(kind).status() === 'hashing';
  }

  protected onFileSelected(event: Event, kind: TabKey): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const s = this.state(kind);
    s.fileName.set(file.name);
    s.fileSize.set(file.size);
    s.loaded.set(0);
    s.checksum.set(null);
    s.error.set(null);
    s.status.set('hashing');
    s.elapsedMs.set(null);

    if (kind === 'crypto') {
      this.cryptoWorker?.terminate();
      this.cryptoWorker = new Worker(new URL('./sha256.worker', import.meta.url), {
        type: 'module',
      });
      this.wire(this.cryptoWorker, s, file);
    } else {
      this.wasmWorker?.terminate();
      this.wasmWorker = new Worker(new URL('./sha256-wasm.worker', import.meta.url), {
        type: 'module',
      });
      this.wire(this.wasmWorker, s, file);
    }
  }

  protected formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(2)} KB`;
    if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(2)} MB`;
    return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
  }

  protected formatElapsed(ms: number | null): string {
    if (ms === null) return '';
    if (ms < 1000) return `${ms.toFixed(0)} ms`;
    return `${(ms / 1000).toFixed(2)} s`;
  }

  private createState(label: string): HasherState {
    const fileSize = signal(0);
    const loaded = signal(0);
    const status = signal<Status>('idle');
    const progress = computed(() => {
      const total = fileSize();
      if (total === 0) return status() === 'done' ? 100 : 0;
      return Math.min(100, Math.floor((loaded() / total) * 100));
    });
    return {
      label,
      fileName: signal<string | null>(null),
      fileSize,
      loaded,
      checksum: signal<string | null>(null),
      error: signal<string | null>(null),
      status,
      elapsedMs: signal<number | null>(null),
      progress,
    };
  }

  private wire(worker: Worker, state: HasherState, file: File): void {
    worker.onmessage = ({ data }: MessageEvent<HashWorkerResponse>) => {
      if (data.type === 'progress') {
        state.loaded.set(data.loaded);
      } else if (data.type === 'done') {
        state.loaded.set(state.fileSize());
        state.checksum.set(data.checksum);
        state.elapsedMs.set(data.elapsedMs);
        state.status.set('done');
      } else {
        state.error.set(data.message);
        state.status.set('error');
      }
    };
    worker.onerror = (e) => {
      state.error.set(e.message || 'Worker error');
      state.status.set('error');
    };
    worker.postMessage({ file } satisfies HashWorkerRequest);
  }
}
