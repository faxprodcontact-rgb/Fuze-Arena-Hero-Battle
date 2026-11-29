// Version minimum des applications (29/11/2026) : les applis iPhone / Android ne se mettent pas à jour seules.
// Le site de test publie `min-version.json` ; une appli plus vieille que ce numéro demande la mise à jour.
// Sans réseau, ou sur le site : on ne bloque jamais.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mustUpdate, versionBelow } from '../src/game/min-version';

const native = () => void ((globalThis as { Capacitor?: unknown }).Capacitor = { isNativePlatform: () => true });
const answer = (body: unknown, status = 200) => vi.fn(async () => new Response(JSON.stringify(body), { status }));

afterEach(() => {
  vi.unstubAllGlobals();
  delete (globalThis as { Capacitor?: unknown }).Capacitor;
});

describe('version minimum', () => {
  it('compare les numéros de version chiffre par chiffre', () => {
    expect(versionBelow('0.80.2', '0.80.3')).toBe(true);
    expect(versionBelow('0.80.10', '0.80.9')).toBe(false);
    expect(versionBelow('0.9.0', '0.80.0')).toBe(true);
    expect(versionBelow('1.0.0', '1.0.0')).toBe(false);
    expect(versionBelow('1.0', '1.0.1')).toBe(true);
  });

  it('appli plus vieille que le minimum publié : il faut la mettre à jour', async () => {
    native();
    vi.stubGlobal('fetch', answer({ min: '99.0.0' }));
    expect(await mustUpdate('0.80.3')).toBe(true);
  });

  it('appli à jour : rien', async () => {
    native();
    vi.stubGlobal('fetch', answer({ min: '0.80.3' }));
    expect(await mustUpdate('0.80.3')).toBe(false);
  });

  it('sans réseau ou réponse illisible : on ne bloque jamais', async () => {
    native();
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
    expect(await mustUpdate('0.80.3')).toBe(false);
    vi.stubGlobal('fetch', answer({ nope: 1 }));
    expect(await mustUpdate('0.80.3')).toBe(false);
    vi.stubGlobal('fetch', answer({}, 404));
    expect(await mustUpdate('0.80.3')).toBe(false);
  });

  it('sur le site (pas une appli) : jamais, il se met à jour tout seul', async () => {
    vi.stubGlobal('fetch', answer({ min: '99.0.0' }));
    expect(await mustUpdate('0.80.3')).toBe(false);
  });
});
