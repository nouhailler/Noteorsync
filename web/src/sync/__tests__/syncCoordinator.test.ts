import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SyncProgress } from '../engine';
import type { UnlockedVaultSession } from '../vault';

const { syncNow } = vi.hoisted(() => ({ syncNow: vi.fn() }));

vi.mock('../vault', () => ({
  createEngineForSession: vi.fn(() => ({ engine: { syncNow } })),
  touchVaultActivity: vi.fn(),
}));

import { syncVaultSession } from '../syncCoordinator';

const result: SyncProgress = {
  phase: 'idle',
  pushedCount: 0,
  pulledCount: 0,
  conflictsCreated: 0,
  mediaUploaded: 0,
  mediaDownloaded: 0,
};

function makeSession(vaultId: string, deviceId: string): UnlockedVaultSession {
  return { vaultId, deviceId } as UnlockedVaultSession;
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('syncVaultSession coordinator', () => {
  beforeEach(() => {
    syncNow.mockReset();
  });

  it('shares one in-flight promise with manual and automatic callers', async () => {
    const pending = deferred<SyncProgress>();
    syncNow.mockReturnValue(pending.promise);
    const session = makeSession('vault-a', 'device-a');

    const manual = syncVaultSession(session);
    const automatic = syncVaultSession(session);

    expect(automatic).toBe(manual);
    expect(syncNow).toHaveBeenCalledTimes(1);
    pending.resolve(result);
    await expect(manual).resolves.toBe(result);
    await expect(automatic).resolves.toBe(result);
  });

  it('does not share a request between different vault sessions', async () => {
    const pending = deferred<SyncProgress>();
    syncNow.mockReturnValue(pending.promise);

    const first = syncVaultSession(makeSession('vault-a', 'device-a'));
    const other = syncVaultSession(makeSession('vault-b', 'device-b'));

    await expect(other).rejects.toThrow('Another vault session');
    expect(syncNow).toHaveBeenCalledTimes(1);
    pending.resolve(result);
    await expect(first).resolves.toBe(result);
  });
});
