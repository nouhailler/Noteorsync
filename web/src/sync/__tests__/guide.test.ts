import { describe, expect, it } from 'vitest';
import { getSyncGuideScenario, SYNC_GUIDE_SCENARIOS } from '../guide';

describe('guided synchronization help', () => {
  it('provides complete scenarios with unique identifiers', () => {
    const ids = SYNC_GUIDE_SCENARIOS.map(scenario => scenario.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(expect.arrayContaining(['new-desktop', 'existing-desktop', 'create-vault', 'troubleshooting']));
    for (const scenario of SYNC_GUIDE_SCENARIOS) {
      expect(scenario.steps.length).toBeGreaterThan(0);
      for (const step of scenario.steps) {
        expect(step.title.length).toBeGreaterThan(0);
        expect(step.body.length).toBeGreaterThan(0);
      }
    }
  });

  it('guides a new Desktop through pairing without copying the old configuration', () => {
    const scenario = getSyncGuideScenario('new-desktop');
    const commands = scenario.steps.map(step => step.command ?? '').join('\n');
    expect(commands).toContain('sync_runtime.py join');
    expect(scenario.steps.map(step => step.body).join(' ')).toContain('Ne copie pas l’ancien fichier sync-test.json');
    expect(scenario.steps.map(step => step.warning ?? '').join(' ')).toContain('localhost');
  });

  it('explains HTTPS, CORS and the difference between PWA and server URLs', () => {
    const troubleshooting = getSyncGuideScenario('troubleshooting');
    const content = troubleshooting.steps.map(step => `${step.title} ${step.body} ${step.warning ?? ''}`).join(' ');
    expect(content).toContain('HTTPS');
    expect(content).toContain('CORS');
    expect(content).toContain('localhost');
    expect(content).toContain('noteorsync.pages.dev');
    expect(getSyncGuideScenario('unknown').id).toBe('new-desktop');
  });
});
