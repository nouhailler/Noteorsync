export interface BuildInfo {
  version: string;
  commit: string;
  releaseDate: string;
  buildDate: string;
}

export interface UpdateCenterState {
  current: BuildInfo;
  latest: BuildInfo | null;
  lastCheck: string | null;
  checking: boolean;
  updateAvailable: boolean;
  updateReady: boolean;
  error: string | null;
}

const LAST_CHECK_KEY = 'noteor-update-last-check';
const UPDATE_CHECK_INTERVAL_MS = 5 * 60 * 1000;
const SERVICE_WORKER_UPDATE_INTERVAL_MS = 60 * 1000;

const currentBuildInfo: BuildInfo = {
  version: typeof __NOTEOR_APP_VERSION__ !== 'undefined' ? __NOTEOR_APP_VERSION__ : 'dev',
  commit: typeof __NOTEOR_BUILD_COMMIT__ !== 'undefined' ? __NOTEOR_BUILD_COMMIT__ : 'dev',
  releaseDate: typeof __NOTEOR_RELEASE_DATE__ !== 'undefined' ? __NOTEOR_RELEASE_DATE__ : '',
  buildDate: typeof __NOTEOR_BUILD_DATE__ !== 'undefined' ? __NOTEOR_BUILD_DATE__ : '',
};

function readLastCheck(): string | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(LAST_CHECK_KEY) : null;
  } catch {
    return null;
  }
}

function writeLastCheck(value: string): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(LAST_CHECK_KEY, value);
  } catch {
    // Storage can be unavailable in private browsing; the in-memory state still works.
  }
}

let state: UpdateCenterState = {
  current: currentBuildInfo,
  latest: null,
  lastCheck: readLastCheck(),
  checking: false,
  updateAvailable: false,
  updateReady: false,
  error: null,
};

const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of [...listeners]) listener();
}

function setState(patch: Partial<UpdateCenterState>): void {
  state = { ...state, ...patch };
  emit();
}

export function getUpdateCenterState(): UpdateCenterState {
  return state;
}

export function subscribeUpdateCenter(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function isNewerBuild(current: BuildInfo, latest: BuildInfo): boolean {
  return latest.commit !== current.commit;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function parseBuildInfo(value: unknown): BuildInfo {
  if (!value || typeof value !== 'object') throw new Error('version.json invalide.');
  const candidate = value as Record<string, unknown>;
  for (const key of ['version', 'commit', 'releaseDate', 'buildDate']) {
    if (typeof candidate[key] !== 'string' || !candidate[key]) {
      throw new Error(`version.json : champ ${key} absent.`);
    }
  }
  return {
    version: candidate.version as string,
    commit: candidate.commit as string,
    releaseDate: candidate.releaseDate as string,
    buildDate: candidate.buildDate as string,
  };
}

export async function fetchLatestBuildInfo(
  fetchImpl: typeof fetch = globalThis.fetch,
): Promise<BuildInfo> {
  const response = await fetchImpl('/version.json', { cache: 'no-store' });
  if (!response.ok) throw new Error(`version.json : HTTP ${response.status}.`);
  return parseBuildInfo(await response.json());
}

async function getRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
  return navigator.serviceWorker.register('/sw.js', { scope: '/' });
}

async function registerBackgroundSync(registration: ServiceWorkerRegistration): Promise<void> {
  const sync = (registration as ServiceWorkerRegistration & {
    sync?: { register: (tag: string) => Promise<void> };
  }).sync;
  if (!sync) return;
  try {
    await sync.register('noteor-update-check');
  } catch {
    // Background Sync is optional and may be denied by the browser.
  }
}

export async function checkForUpdates(): Promise<void> {
  if (state.checking) return;
  setState({ checking: true, error: null });
  try {
    const registration = await getRegistration();
    if (registration) {
      await registration.update();
      await registerBackgroundSync(registration);
    }
    const latest = await fetchLatestBuildInfo();
    setState({
      latest,
      updateAvailable: isNewerBuild(state.current, latest) || state.updateReady || Boolean(registration?.waiting),
      updateReady: state.updateReady || Boolean(registration?.waiting),
    });
  } catch (error) {
    setState({ error: errorMessage(error) });
  } finally {
    const lastCheck = new Date().toISOString();
    writeLastCheck(lastCheck);
    setState({ lastCheck, checking: false });
  }
}

export async function forceUpdate(): Promise<void> {
  if (state.checking) return;
  setState({ checking: true, error: null });
  try {
    const registration = await getRegistration();
    if (registration) {
      await registration.update();
      const waiting = registration.waiting;
      if (waiting && typeof navigator !== 'undefined') {
        const controllerChanged = new Promise<void>(resolve => {
          navigator.serviceWorker.addEventListener('controllerchange', () => resolve(), { once: true });
        });
        waiting.postMessage({ type: 'SKIP_WAITING' });
        await Promise.race([
          controllerChanged,
          new Promise<void>(resolve => setTimeout(resolve, 3000)),
        ]);
      }
    }
    setState({ updateReady: false, updateAvailable: false });
    if (typeof window !== 'undefined') window.location.reload();
  } catch (error) {
    setState({ error: errorMessage(error) });
  } finally {
    setState({ checking: false });
  }
}

/**
 * Registers the service worker and performs periodic update checks while the
 * app is open. The browser remains responsible for background execution;
 * iOS may suspend these checks when the app is closed.
 */
export function startUpdateManager(): () => void {
  let stopped = false;
  let registration: ServiceWorkerRegistration | null = null;
  let hadController = typeof navigator !== 'undefined' && 'serviceWorker' in navigator
    ? Boolean(navigator.serviceWorker.controller)
    : false;

  const onControllerChange = () => {
    if (hadController) setState({ updateAvailable: true, updateReady: true });
    hadController = true;
  };

  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
    void getRegistration()
      .then(value => {
        if (stopped || !value) return;
        registration = value;
        void registerBackgroundSync(value);
      })
      .catch(error => setState({ error: errorMessage(error) }));
  }

  const check = () => {
    if (stopped || (typeof document !== 'undefined' && document.hidden)) return;
    void checkForUpdates();
  };
  const checkServiceWorker = () => {
    if (stopped || !registration) return;
    void registration.update().catch(error => setState({ error: errorMessage(error) }));
  };
  const onVisibilityChange = () => {
    if (typeof document === 'undefined' || !document.hidden) check();
  };
  const onOnline = () => check();

  if (typeof window !== 'undefined') window.addEventListener('online', onOnline);
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibilityChange);

  const checkTimer = setInterval(check, UPDATE_CHECK_INTERVAL_MS);
  const serviceWorkerTimer = setInterval(checkServiceWorker, SERVICE_WORKER_UPDATE_INTERVAL_MS);
  check();

  return () => {
    stopped = true;
    clearInterval(checkTimer);
    clearInterval(serviceWorkerTimer);
    if (typeof window !== 'undefined') window.removeEventListener('online', onOnline);
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibilityChange);
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
    }
  };
}
