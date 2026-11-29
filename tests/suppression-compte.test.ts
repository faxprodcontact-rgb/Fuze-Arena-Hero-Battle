// « Supprimer mon compte » (29/11/2026, exigé par Apple) : le téléphone demande au serveur d'effacer le compte entier
// (fonction supabase/functions/delete-account). Tant que la fonction n'est pas installée, le jeu le voit (404) et efface
// seulement la partie en ligne ; sans réseau, rien n'est effacé et le joueur est prévenu.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@capacitor/app', () => ({ App: { getLaunchUrl: vi.fn(), addListener: vi.fn() } }));
vi.mock('@capacitor/browser', () => ({ Browser: { open: vi.fn(), close: vi.fn(), addListener: vi.fn() } }));

import { createSupabaseAuth } from '../src/game/auth-supabase';

const SESSION_KEY = 'fuze-auth-session';
const APPLE_KEY = 'fuze-apple-refresh';

function memoryStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, String(v)),
    removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(),
  };
}
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const live = () => JSON.stringify({ access_token: 'tok', refresh_token: 'r1', expires_at: Date.now() + 3600_000, provider: 'apple', user: { id: 'u1' } });

beforeEach(() => {
  vi.stubGlobal('localStorage', memoryStorage());
  vi.stubGlobal('location', { search: '', pathname: '/', origin: 'https://localhost', hash: '' });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('suppression du compte sur le serveur', () => {
  it('envoie la session et le jeton Apple, puis oublie tout sur le téléphone', async () => {
    localStorage.setItem(SESSION_KEY, live());
    localStorage.setItem(APPLE_KEY, JSON.stringify('apple-rt'));
    const calls: { url: string; init: RequestInit }[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return reply(200, { deleted: true, appleRevoked: true });
    }));
    const auth = createSupabaseAuth('https://x.supabase.co/', 'anon');
    expect(await auth.deleteAccount()).toBe('deleted');
    const call = calls.find((c) => c.url.endsWith('/functions/v1/delete-account'))!;
    expect(call.url).toBe('https://x.supabase.co/functions/v1/delete-account');
    expect((call.init.headers as Record<string, string>).Authorization).toBe('Bearer tok');
    expect(JSON.parse(String(call.init.body))).toEqual({ apple_refresh_token: 'apple-rt' });
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
    expect(localStorage.getItem(APPLE_KEY)).toBeNull();
  });

  it('fonction pas encore installée (404) : « unavailable », la session reste', async () => {
    localStorage.setItem(SESSION_KEY, live());
    vi.stubGlobal('fetch', vi.fn(async () => reply(404, { message: 'Function not found' })));
    expect(await createSupabaseAuth('https://x.supabase.co', 'anon').deleteAccount()).toBe('unavailable');
    expect(localStorage.getItem(SESSION_KEY)).not.toBeNull();
  });

  it('sans réseau ou refus : « error », rien n’est oublié', async () => {
    localStorage.setItem(SESSION_KEY, live());
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('offline'); }));
    expect(await createSupabaseAuth('https://x.supabase.co', 'anon').deleteAccount()).toBe('error');
    vi.stubGlobal('fetch', vi.fn(async () => reply(500, { error: 'user' })));
    expect(await createSupabaseAuth('https://x.supabase.co', 'anon').deleteAccount()).toBe('error');
    expect(localStorage.getItem(SESSION_KEY)).not.toBeNull();
  });

  it('connexion par Apple : le jeton Apple est gardé pour pouvoir le révoquer', async () => {
    localStorage.setItem('fuze-auth-pending', JSON.stringify({ provider: 'apple', verifier: 'v', mode: 'signin' }));
    vi.stubGlobal('location', { search: '?code=abc', pathname: '/', origin: 'https://localhost', hash: '' });
    vi.stubGlobal('history', { replaceState: vi.fn() });
    vi.stubGlobal('fetch', vi.fn(async () => reply(200, {
      access_token: 'a', refresh_token: 'r', expires_in: 3600, provider_refresh_token: 'apple-rt-2',
      user: { id: 'u2', email: 'x@y.z', app_metadata: { provider: 'apple' } },
    })));
    const r = await createSupabaseAuth('https://x.supabase.co', 'anon').finish();
    expect(r).toMatchObject({ ok: true, user: { id: 'u2', provider: 'apple' } });
    expect(JSON.parse(localStorage.getItem(APPLE_KEY) ?? 'null')).toBe('apple-rt-2');
  });
});
