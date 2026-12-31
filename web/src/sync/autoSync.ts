import { db } from '../db';
import { SyncHttpError, type SyncProgress } from './engine';
import { subscribeSyncCompletion, syncVaultSession } from './syncCoordinator';
import {
  getActiveVaultSession,
  subscribeVaultSession,
  type UnlockedVaultSession,
} from './vault';

export interface AutoSyncOptions {
  getSession?: () => UnlockedVaultSession | null;
  subscribeSession?: (listener: () => void) => () => void;
  subscribeCompletion?: (listener: (error: unknown | null) => void) => () => void;
  sync?: (session: UnlockedVaultSession) => Promise<SyncProgress>;
  hasPending?: () => Promise<boolean>;
  pollIntervalMs?: number;
  periodicIntervalMs?: number;
  debounceMs?: number;
  retryDelayMs?: number;
}

const DEFAULT_POLL_INTERVAL_MS = 2000;
const DEFAULT_PERIODIC_INTERVAL_MS = 30000;
const DEFAULT_DEBOUNCE_MS = 1000;
const DEFAULT_RETRY_DELAY_MS = 15000;

function defaultHasPending(): Promise<boolean> {
  return db.sync_operations
    .where('status')
    .equals('pending')
    .count()
    .then(count => count > 0);
}

export function isRetryableNetworkError(error: unknown): boolean {
  if (error instanceof SyncHttpError || !(error instanceof Error)) return false;
  return /fetch|network|offline|timeout|connection/i.test(error.message);
}

/**
 * Starts foreground auto-sync and returns its cleanup function.
 * The manual SyncModal button uses the same coordinator, so both paths share
 * one in-flight request and one retry policy.
 */
export function startAutoSync(options: AutoSyncOptions = {}): () => void {
  const getSession = options.getSession ?? getActiveVaultSession;
  const subscribeSession = options.subscribeSession ?? subscribeVaultSession;
  const subscribeCompletion = options.subscribeCompletion ?? subscribeSyncCompletion;
  const sync = options.sync ?? ((session: UnlockedVaultSession) => syncVaultSession(session));
  const hasPending = options.hasPending ?? defaultHasPending;
  const pollIntervalMs = options.pollIntervalMs ?? DEFAULT_POLL_INTERVAL_MS;
  const periodicIntervalMs = options.periodicIntervalMs ?? DEFAULT_PERIODIC_INTERVAL_MS;
  const debounceMs = options.debounceMs ?? DEFAULT_DEBOUNCE_MS;
  const retryDelayMs = options.retryDelayMs ?? DEFAULT_RETRY_DELAY_MS;

  let stopped = false;
  let running = false;
  let rerun = false;
  let paused = false;
  let retryAt = 0;
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;

  const clearDebounce = () => {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
  };

  const scheduleSync = () => {
    if (stopped || paused || !getSession()) return;
    clearDebounce();
    const delay = Math.max(debounceMs, retryAt - Date.now());
    debounceTimer = setTimeout(() => {
      debounceTimer = null;
      void runSync();
    }, delay);
  };

  const handleSuccess = () => {
    paused = false;
    retryAt = 0;
  };

  const handleError = (error: unknown) => {
    if (isRetryableNetworkError(error)) {
      retryAt = Date.now() + retryDelayMs;
      scheduleSync();
    } else {
      // HTTP, authentication and data errors require explicit user action.
      paused = true;
      clearDebounce();
    }
  };

  const runSync = async () => {
    if (stopped) return;
    if (running) {
      rerun = true;
      return;
    }
    const session = getSession();
    if (!session || paused) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    if (Date.now() < retryAt) {
      scheduleSync();
      return;
    }

    running = true;
    try {
      await sync(session);
      handleSuccess();
    } catch (error) {
      handleError(error);
    } finally {
      running = false;
      if (rerun) {
        rerun = false;
        scheduleSync();
      }
    }
  };

  const checkPending = async () => {
    if (stopped || paused || !getSession()) return;
    try {
      if (await hasPending()) scheduleSync();
    } catch {
      // IndexedDB can be unavailable during a browser restart; retry later.
    }
  };

  const onVisibilityChange = () => {
    if (typeof document === 'undefined' || !document.hidden) {
      paused = false;
      retryAt = 0;
      scheduleSync();
    }
  };
  const onConnectivityOrFocus = () => {
    paused = false;
    retryAt = 0;
    scheduleSync();
  };

  const unsubscribeSession = subscribeSession(() => {
    if (!getSession()) {
      clearDebounce();
      return;
    }
    paused = false;
    retryAt = 0;
    scheduleSync();
  });
  const unsubscribeCompletion = subscribeCompletion(error => {
    if (error === null) handleSuccess();
    else handleError(error);
  });

  if (typeof window !== 'undefined') {
    window.addEventListener('online', onConnectivityOrFocus);
    window.addEventListener('focus', onConnectivityOrFocus);
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibilityChange);
  }

  const pollTimer = setInterval(() => {
    void checkPending();
  }, pollIntervalMs);
  const periodicTimer = setInterval(() => {
    if (typeof document === 'undefined' || !document.hidden) scheduleSync();
  }, periodicIntervalMs);

  void checkPending();
  scheduleSync();

  return () => {
    stopped = true;
    clearDebounce();
    clearInterval(pollTimer);
    clearInterval(periodicTimer);
    unsubscribeSession();
    unsubscribeCompletion();
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', onConnectivityOrFocus);
      window.removeEventListener('focus', onConnectivityOrFocus);
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    }
  };
}
