import { describe, expect, it, vi } from 'vitest';
import {
  fetchLatestBuildInfo,
  isNewerBuild,
  type BuildInfo,
} from '../updates';

const current: BuildInfo = {
  version: '0.1.0',
  commit: 'abc1234',
  releaseDate: '2026-12-31T00:00:00Z',
  buildDate: '2026-12-31T00:00:00Z',
};

const latest: BuildInfo = {
  ...current,
  commit: 'def5678',
  releaseDate: '2027-01-01T00:00:00Z',
};

describe('PWA update information', () => {
  it('detects a different build commit', () => {
    expect(isNewerBuild(current, latest)).toBe(true);
    expect(isNewerBuild(current, current)).toBe(false);
  });

  it('reads version.json without using the HTTP cache', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(latest), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    await expect(fetchLatestBuildInfo(fetchImpl)).resolves.toEqual(latest);
    expect(fetchImpl).toHaveBeenCalledWith('/version.json', { cache: 'no-store' });
  });

  it('rejects invalid version metadata', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response('{}', { status: 200 }),
    );
    await expect(fetchLatestBuildInfo(fetchImpl)).rejects.toThrow('version.json');
  });

  it('reports HTTP errors from version.json', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response('unavailable', { status: 503 }));
    await expect(fetchLatestBuildInfo(fetchImpl)).rejects.toThrow('HTTP 503');
  });
});
