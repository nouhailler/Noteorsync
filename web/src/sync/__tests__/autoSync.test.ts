import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { startAutoSync } from '../autoSync';
import { SyncHttpError, type SyncProgress } from '../engine';
import type { UnlockedVaultSession } from '../vault';

const session = {
  vaultId: 'vault-test',
  deviceId: 'device-test',
} as UnlockedVaultSession;

const result: SyncProgress = {
  phase: 'idle',
  pushedCount: 0,
  pulledCount: 0,
  conflictsCreated: 0,
  mediaUploaded: 0,
  mediaDownloaded: 0,
};

const baseOptions = {
  getSession: () => session,
  subscribeSession: () => () => {},
  subscribeCompletion: () => () => {},
  pollIntervalMs: 1000,
  periodicIntervalMs: 60000,
  debounceMs: 100,
  retryDelayMs: 1000,
};

describe('automatic PWA synchronization', () => {
  let stop: (() => void) | undefined;

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    stop?.();
    stop = undefined;
    vi.useRealTimers();
  });

  it('synchronizes after a pending local modification', async () => {
    let pending = false;
    const sync = vi.fn().mockResolvedValue(result);
    stop = startAutoSync({
      ...baseOptions,
      sync,
      hasPending: async () => pending,
    });

    // Initial foreground synchronization.
    await vi.advanceTimersByTimeAsync(100);
    expect(sync).toHaveBeenCalledTimes(1);
    sync.mockClear();

    pending = true;
    await vi.advanceTimersByTimeAsync(1100);
    expect(sync).toHaveBeenCalledTimes(1);
  });

  it('retries a network error after the backoff delay', async () => {
    const sync = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValue(result);
    stop = startAutoSync({ ...baseOptions, sync, hasPending: async () => false });

    await vi.advanceTimersByTimeAsync(100);
    expect(sync).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1000);
    expect(sync).toHaveBeenCalledTimes(2);
  });

  it('does not retry an HTTP authentication error automatically', async () => {
    const sync = vi.fn().mockRejectedValue(
      new SyncHttpError(401, 'UNAUTHORIZED', 'Invalid token'),
    );
    stop = startAutoSync({ ...baseOptions, sync, hasPending: async () => true });

    await vi.advanceTimersByTimeAsync(100);
    expect(sync).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(5000);
    expect(sync).toHaveBeenCalledTimes(1);
  });

  it('stops scheduling work when cleaned up', async () => {
    const sync = vi.fn().mockResolvedValue(result);
    stop = startAutoSync({ ...baseOptions, sync, hasPending: async () => true });
    stop();
    stop = undefined;

    await vi.advanceTimersByTimeAsync(5000);
    expect(sync).not.toHaveBeenCalled();
  });
});
