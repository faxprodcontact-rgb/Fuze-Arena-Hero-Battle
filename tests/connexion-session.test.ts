// Connexion Supabase (auth-supabase.ts), cas relevés par la relecture du 29/11/2026 :
// - une panne passagère du serveur pendant le rafraîchissement ne doit pas faire oublier la session ;
// - dans l'application Android, si le jeu est fermé pendant la page Google / Apple, la connexion se termine au retour.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@capacitor/app', () => ({ App: { getLaunchUrl: vi.fn(), addListener: vi.fn() } }));
vi.mock('@capacitor/browser', () => ({ Browser: { open: vi.fn(), close: vi.fn(), addListener: vi.fn() } }));

import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { createSupabaseAuth, NATIVE_BACK } from '../src/game/auth-supabase';

const SESSION_KEY = 'fuze-auth-session';
const PENDING_KEY = 'fuze-auth-pending';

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

const expired = () => JSON.stringify({ access_token: 'old', refresh_token: 'r1', expires_at: Date.now() - 1000, provider: 'google' });

beforeEach(() => {
  vi.stubGlobal('localStorage', memoryStorage());
  vi.stubGlobal('location', { search: '', pathname: '/', origin: 'https://localhost', hash: '' });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  delete (globalThis as { Capacitor?: unknown }).Capacitor;
});

describe('session de connexion', () => {
  it('serveur en panne pendant le rafraîchissement : la session est gardée, on réessaiera', async () => {
    localStorage.setItem(SESSION_KEY, expired());
    vi.stubGlobal('fetch', vi.fn(async () => reply(503, { msg: 'Service Unavailable' })));
    const auth = createSupabaseAuth('https://x.supabase.co', 'anon');
    const err = await auth.cloud.load('u-1').then(() => null, (e: Error) => e);
    expect(err).toBeInstanceOf(Error);
    expect(err!.message).not.toBe('no-session');
    expect(localStorage.getItem(SESSION_KEY)).not.toBeNull();
  });

  it('jeton refusé par le serveur : la session est oubliée (il faut se reconnecter)', async () => {
    localStorage.setItem(SESSION_KEY, expired());
    vi.stubGlobal('fetch', vi.fn(async () => reply(400, { error: 'invalid_grant', error_description: 'Invalid Refresh Token' })));
    const auth = createSupabaseAuth('https://x.supabase.co', 'anon');
    await expect(auth.cloud.load('u-1')).rejects.toThrow('no-session');
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });
});

describe('connexion dans l’application', () => {
  const native = () => void ((globalThis as { Capacitor?: unknown }).Capacitor = { isNativePlatform: () => true });

  it('le code secret de la connexion est gardé sur le téléphone avant d’ouvrir la page Google', async () => {
    native();
    vi.mocked(App.addListener).mockResolvedValue({ remove: async () => undefined } as never);
    vi.mocked(Browser.addListener).mockResolvedValue({ remove: async () => undefined } as never);
    vi.mocked(Browser.open).mockResolvedValue(undefined);
    const auth = createSupabaseAuth('https://x.supabase.co', 'anon');
    void auth.start('google', 'signin');
    await vi.waitFor(() => expect(Browser.open).toHaveBeenCalled());
    const pending = JSON.parse(localStorage.getItem(PENDING_KEY) ?? 'null') as { verifier?: string; native?: boolean } | null;
    expect(pending?.verifier).toMatch(/.{20,}/);
    expect(pending?.native).toBe(true);
  });

  it('jeu fermé pendant la page Google : la connexion se termine au retour dans l’application', async () => {
    native();
    localStorage.setItem(PENDING_KEY, JSON.stringify({ provider: 'google', verifier: 'v-123', mode: 'signin', native: true }));
    vi.mocked(App.getLaunchUrl).mockResolvedValue({ url: `${NATIVE_BACK}?code=c-9` });
    const sent: unknown[] = [];
    vi.stubGlobal('fetch', vi.fn(async (_url: string, init: { body: string }) => {
      sent.push(JSON.parse(init.body));
      return reply(200, { access_token: 'a', refresh_token: 'r', expires_in: 3600, user: { id: 'u-1', email: 'a@b.c' } });
    }));
    const auth = createSupabaseAuth('https://x.supabase.co', 'anon');
    const r = await auth.finish();
    expect(r).toEqual({ ok: true, user: { provider: 'google', id: 'u-1', email: 'a@b.c' } });
    expect(sent[0]).toEqual({ auth_code: 'c-9', code_verifier: 'v-123' });
    expect(localStorage.getItem(PENDING_KEY)).toBeNull();
  });
});
