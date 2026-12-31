import type { SyncProgress } from './engine';
import { createEngineForSession, touchVaultActivity, type UnlockedVaultSession } from './vault';

type ProgressListener = (progress: SyncProgress) => void;
type CompletionListener = (error: unknown | null) => void;

interface ActiveSync {
  key: string;
  promise: Promise<SyncProgress>;
}

let activeSync: ActiveSync | null = null;
const progressListeners = new Set<ProgressListener>();
const completionListeners = new Set<CompletionListener>();

function sessionKey(session: UnlockedVaultSession): string {
  return `${session.vaultId}:${session.deviceId}`;
}

function notifyCompletion(error: unknown | null): void {
  for (const listener of [...completionListeners]) {
    try {
      listener(error);
    } catch {
      // A UI listener must never break the synchronization itself.
    }
  }
}

export function subscribeSyncCompletion(listener: CompletionListener): () => void {
  completionListeners.add(listener);
  return () => completionListeners.delete(listener);
}

/**
 * Runs one synchronization for a vault session. Manual and automatic callers
 * share the same promise, so they cannot push/pull concurrently.
 */
export function syncVaultSession(
  session: UnlockedVaultSession,
  options: { onProgress?: ProgressListener } = {},
): Promise<SyncProgress> {
  const key = sessionKey(session);
  touchVaultActivity();
  if (options.onProgress) progressListeners.add(options.onProgress);

  if (activeSync) {
    if (activeSync.key !== key) {
      if (options.onProgress) progressListeners.delete(options.onProgress);
      return Promise.reject(new Error('Another vault session is already synchronizing.'));
    }
    return activeSync.promise;
  }

  const { engine } = createEngineForSession(session);
  const promise = engine.syncNow({
    onProgress: progress => {
      for (const listener of [...progressListeners]) listener(progress);
    },
  });
  activeSync = { key, promise };

  const settle = (error: unknown | null) => {
    if (activeSync?.promise === promise) activeSync = null;
    progressListeners.clear();
    notifyCompletion(error);
  };
  promise.then(() => settle(null), error => settle(error));
  return promise;
}
