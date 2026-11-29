// Connexion par Supabase Auth, sans bibliothèque : quelques appels à l'API de Supabase (« GoTrue »), flux PKCE.
// Chargé à la demande par auth.ts, SEULEMENT quand VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY sont donnés.
// À l'étape du serveur, on pourra le remplacer par @supabase/supabase-js (il faudra la bibliothèque pour la base de
// données) : les fonctions d'auth.ts ne changeront pas. À VÉRIFIER au branchement (rien n'a pu être essayé sans
// projet Supabase) : docs/connexion-comptes.md, « Ce que Claude fera ».
//
// Site (navigateur) :
//   1. start()  : garde un « vérificateur » secret, part vers <url>/auth/v1/authorize?provider=google|apple&…
//   2. Google / Apple → Supabase → retour sur le jeu avec ?code=… (adresse autorisée dans Supabase, Redirect URLs)
//   3. finish() : échange le code contre une session (POST /token?grant_type=pkce), lit l'utilisateur.
// Application iPhone / Android (Capacitor, 28/11/2026) : même flux, mais la page de Google / Apple s'ouvre dans le
//   navigateur du téléphone (module Browser : Google refuse les fenêtres web internes), et le retour se fait par
//   l'adresse de l'application `com.fuzearena.herobattle://login-callback` (module App, « appUrlOpen ») : pas de
//   rechargement, start() rend directement le résultat. Cette adresse doit être dans « Redirect URLs » de Supabase,
//   et déclarée dans l'application (fait par testflight.yml et apk.yml).
// idToken() (POST /token?grant_type=id_token) reste prêt pour des modules natifs Google / Apple, si on en veut un jour.
import type { AuthFail, AuthProvider, AuthResult, AuthUser } from './auth';
import type { CloudBackend, CloudRow, CloudWrite } from './cloud-save';

const SESSION_KEY = 'fuze-auth-session';
const PENDING_KEY = 'fuze-auth-pending';
/**
 * Le jeton Apple (« provider refresh token ») reçu à la connexion par Apple : gardé sur le téléphone pour que la
 * suppression du compte puisse le révoquer chez Apple (exigé par Apple, 29/11 ; supabase/functions/delete-account).
 */
const APPLE_TOKEN_KEY = 'fuze-apple-refresh';

interface Session {
  access_token: string;
  refresh_token: string;
  /** Fin de validité (ms). */
  expires_at: number;
  provider: AuthProvider;
}

interface Pending {
  provider: AuthProvider;
  verifier: string;
  /** signin : premier lancement ; link : depuis les réglages (la partie du téléphone est gardée). */
  mode: 'signin' | 'link';
  /** Connexion partie de l'application (le retour arrive par NATIVE_BACK, pas par l'adresse du site). */
  native?: boolean;
}

/** Une réponse d'erreur de Supabase, avec son code (400/401 : refus définitif ; 5xx, 429 : passager). */
class HttpError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

function readJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
function writeJson(key: string, v: unknown): void {
  try {
    if (v === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(v));
  } catch {
    // stockage indisponible
  }
}

const fail = (reason: AuthFail, message?: string): AuthResult => ({ ok: false, reason, ...(message ? { message } : {}) });

function b64url(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Vérificateur PKCE (secret, reste sur le téléphone) et son empreinte (envoyée). */
async function pkce(): Promise<{ verifier: string; challenge: string }> {
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(48)));
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return { verifier, challenge: b64url(new Uint8Array(hash)) };
}

/** L'adresse de retour dans l'application iPhone / Android (déclarée dans l'application et dans Supabase). */
export const NATIVE_BACK = 'com.fuzearena.herobattle://login-callback';

/** Vrai dans l'application iPhone / Android (Capacitor pose `window.Capacitor` avant le jeu), faux sur le site. */
export function isNativeApp(): boolean {
  const cap = (globalThis as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return cap?.isNativePlatform?.() === true;
}

/** L'adresse du jeu, sans ?… ni #… (doit être dans la liste « Redirect URLs » de Supabase). */
function backUrl(): string {
  return location.origin + location.pathname;
}

export function createSupabaseAuth(url: string, key: string) {
  const api = url.replace(/\/+$/, '') + '/auth/v1';
  const headers = (token?: string): Record<string, string> => ({
    apikey: key,
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  });

  async function post(path: string, body: unknown, token?: string): Promise<Record<string, unknown>> {
    const res = await fetch(api + path, { method: 'POST', headers: headers(token), body: JSON.stringify(body) });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) throw new HttpError(String(data.error_description ?? data.msg ?? data.message ?? res.status), res.status);
    return data;
  }

  function toUser(raw: Record<string, unknown>, provider: AuthProvider): AuthUser {
    const email = typeof raw.email === 'string' && raw.email ? raw.email : undefined;
    return { provider, id: String(raw.id), ...(email ? { email } : {}) };
  }

  /** Une réponse de /token : la session est gardée sur le téléphone, l'utilisateur est renvoyé. */
  function keep(data: Record<string, unknown>, provider: AuthProvider): AuthResult {
    const user = data.user as Record<string, unknown> | undefined;
    if (!data.access_token || !user?.id) return fail('error', 'no session');
    // seulement à la connexion par Apple (un rafraîchissement de session ne le renvoie pas)
    if (provider === 'apple' && typeof data.provider_refresh_token === 'string' && data.provider_refresh_token) {
      writeJson(APPLE_TOKEN_KEY, data.provider_refresh_token);
    }
    writeJson(SESSION_KEY, {
      access_token: String(data.access_token),
      refresh_token: String(data.refresh_token ?? ''),
      expires_at: Date.now() + Number(data.expires_in ?? 3600) * 1000,
      provider,
    } satisfies Session);
    return { ok: true, user: toUser(user, provider) };
  }

  /**
   * Une session encore bonne (rafraîchie si elle a expiré), ou null (plus de session : il faut se reconnecter).
   * Une panne passagère (réseau coupé, serveur en panne, trop de demandes) fait échouer l'appel sans oublier la session.
   */
  let refreshing: Promise<Session | null> | undefined;
  async function session(): Promise<Session | null> {
    const s = readJson<Session>(SESSION_KEY);
    if (!s) return null;
    if (s.expires_at - 60_000 > Date.now()) return s;
    // un seul rafraîchissement à la fois (la connexion et la sauvegarde en ligne peuvent le demander ensemble)
    refreshing ??= (async () => {
      try {
        const data = await post('/token?grant_type=refresh_token', { refresh_token: s.refresh_token });
        return keep(data, s.provider).ok ? readJson<Session>(SESSION_KEY) : null;
      } catch (e) {
        // (29/11) seul un refus du serveur (jeton refusé : 400 / 401) finit la session ; avant, une panne de quelques
        // secondes (5xx) l'effaçait aussi et la sauvegarde en ligne s'arrêtait pour toujours
        if (e instanceof HttpError && (e.status === 400 || e.status === 401)) {
          writeJson(SESSION_KEY, null);
          return null;
        }
        throw e;
      } finally {
        refreshing = undefined;
      }
    })();
    return refreshing;
  }

  // ---- La partie en ligne (table « saves », une ligne par joueur ; cloud-save.ts décide quand lire et écrire) ----
  const saves = url.replace(/\/+$/, '') + '/rest/v1/saves';

  async function rest(method: string, query: string, body?: unknown, prefer?: string): Promise<unknown[]> {
    const s = await session();
    if (!s) throw new Error('no-session');
    const text = body === undefined ? undefined : JSON.stringify(body);
    const res = await fetch(`${saves}?${query}`, {
      method,
      headers: { ...headers(s.access_token), ...(prefer ? { Prefer: prefer } : {}) },
      ...(text === undefined ? {} : { body: text }),
      // la page peut se fermer juste après (retour à l'accueil du téléphone) : la requête doit finir quand même
      // (permis par le navigateur seulement pour les petits envois)
      keepalive: text !== undefined && text.length < 60_000,
    });
    if (!res.ok) throw new Error(`saves ${res.status}`);
    return res.status === 204 ? [] : ((await res.json().catch(() => [])) as unknown[]);
  }

  const cloud: CloudBackend = {
    async load(playerId) {
      const q = new URLSearchParams({ player_id: `eq.${playerId}`, select: 'data,updated_at,campaign_cleared,power' });
      return ((await rest('GET', q.toString()))[0] as CloudRow | undefined) ?? null;
    },
    async write(playerId, row: CloudWrite, expect) {
      if (expect) {
        // la ligne n'est remplacée que si personne d'autre ne l'a changée depuis notre dernière lecture
        const q = new URLSearchParams({ player_id: `eq.${playerId}`, updated_at: `eq.${expect}`, select: 'updated_at' });
        const rows = (await rest('PATCH', q.toString(), row, 'return=representation')) as { updated_at: string }[];
        return rows[0]?.updated_at ?? null;
      }
      const q = new URLSearchParams({ on_conflict: 'player_id', select: 'updated_at' });
      const rows = (await rest('POST', q.toString(), { player_id: playerId, ...row }, 'resolution=merge-duplicates,return=representation')) as { updated_at: string }[];
      if (!rows[0]) throw new Error('saves: no row');
      return rows[0].updated_at;
    },
    async remove(playerId) {
      await rest('DELETE', new URLSearchParams({ player_id: `eq.${playerId}` }).toString());
    },
  };

  /**
   * Dans l'application : Google / Apple s'ouvre dans le navigateur du téléphone, le retour arrive par l'adresse de
   * l'application. Rend le résultat quand le joueur est revenu (ou « cancelled » s'il a refermé la page).
   */
  async function startNative(provider: AuthProvider, mode: Pending['mode']): Promise<AuthResult> {
    try {
      const [{ Browser }, { App }] = await Promise.all([import('@capacitor/browser'), import('@capacitor/app')]);
      const { verifier, challenge } = await pkce();
      // (29/11) gardé sur le téléphone : si Android ferme le jeu pendant la page Google / Apple, le jeu relancé par
      // l'adresse de retour termine la connexion avec (finish) ; avant, il n'était qu'en mémoire et la connexion était perdue
      writeJson(PENDING_KEY, { provider, verifier, mode, native: true } satisfies Pending);
      const q = new URLSearchParams({ provider, redirect_to: NATIVE_BACK, code_challenge: challenge, code_challenge_method: 's256' });
      return await new Promise<AuthResult>((resolve) => {
        let back = false;
        let done = false;
        const subs: { remove: () => Promise<void> }[] = [];
        const end = (r: AuthResult) => {
          if (done) return;
          done = true;
          writeJson(PENDING_KEY, null);
          for (const s of subs) void s.remove();
          resolve(r);
        };
        void (async () => {
          subs.push(await App.addListener('appUrlOpen', ({ url }) => {
            if (!url.startsWith(NATIVE_BACK) || back) return;
            back = true;
            // (Android referme la page tout seul ; sur iPhone il faut le demander)
            void Browser.close().catch(() => undefined);
            const params = new URL(url).searchParams;
            const code = params.get('code');
            const error = params.get('error');
            if (!code) return end(fail(error === 'access_denied' ? 'cancelled' : 'error', params.get('error_description') ?? error ?? 'no code'));
            post('/token?grant_type=pkce', { auth_code: code, code_verifier: verifier })
              .then((data) => end(keep(data, provider)), (e) => end(fail('error', String(e))));
          }));
          // la page refermée sans être allé au bout (on laisse au retour le temps d'arriver : sur Android il suit de peu)
          subs.push(await Browser.addListener('browserFinished', () => {
            setTimeout(() => { if (!back) end(fail('cancelled')); }, 1500);
          }));
          await Browser.open({ url: `${api}/authorize?${q}` });
        })().catch((e) => end(fail('error', String(e))));
      });
    } catch (e) {
      return fail('error', String(e));
    }
  }

  /**
   * Dans l'application, au lancement : le jeu a été fermé pendant la page Google / Apple (Android le fait quand il manque
   * de mémoire) et relancé par l'adresse de retour. On termine la connexion avec le code secret gardé (null sinon).
   */
  async function finishNative(): Promise<AuthResult | null> {
    const pending = readJson<Pending>(PENDING_KEY);
    if (!pending?.native) return null;
    try {
      const { App } = await import('@capacitor/app');
      const launch = await App.getLaunchUrl();
      if (!launch?.url?.startsWith(NATIVE_BACK)) return null;
      writeJson(PENDING_KEY, null);
      const params = new URL(launch.url).searchParams;
      const code = params.get('code');
      const error = params.get('error');
      if (!code) return fail(error === 'access_denied' ? 'cancelled' : 'error', params.get('error_description') ?? error ?? 'no code');
      return keep(await post('/token?grant_type=pkce', { auth_code: code, code_verifier: pending.verifier }), pending.provider);
    } catch (e) {
      return fail('error', String(e));
    }
  }

  return {
    cloud,

    async start(provider: AuthProvider, mode: Pending['mode']): Promise<AuthResult> {
      if (isNativeApp()) return startNative(provider, mode);
      try {
        const { verifier, challenge } = await pkce();
        writeJson(PENDING_KEY, { provider, verifier, mode } satisfies Pending);
        const q = new URLSearchParams({
          provider,
          redirect_to: backUrl(),
          code_challenge: challenge,
          code_challenge_method: 's256',
        });
        location.assign(`${api}/authorize?${q}`);
        return fail('redirecting');
      } catch (e) {
        return fail('error', String(e));
      }
    },

    async finish(): Promise<AuthResult | null> {
      if (isNativeApp()) return finishNative();
      const params = new URLSearchParams(location.search);
      const pending = readJson<Pending>(PENDING_KEY);
      const code = params.get('code');
      const error = params.get('error');
      if (!pending || (!code && !error)) return null;
      writeJson(PENDING_KEY, null);
      // l'adresse redevient propre (sans ?code=…)
      history.replaceState(null, '', backUrl() + location.hash);
      if (error) return fail(error === 'access_denied' ? 'cancelled' : 'error', params.get('error_description') ?? error);
      try {
        return keep(await post('/token?grant_type=pkce', { auth_code: code, code_verifier: pending.verifier }), pending.provider);
      } catch (e) {
        return fail('error', String(e));
      }
    },

    async idToken(provider: AuthProvider, idToken: string, nonce?: string): Promise<AuthResult> {
      try {
        return keep(await post('/token?grant_type=id_token', { provider, id_token: idToken, ...(nonce ? { nonce } : {}) }), provider);
      } catch (e) {
        return fail('error', String(e));
      }
    },

    async user(): Promise<AuthUser | null> {
      const s = await session().catch(() => null);
      if (!s) return null;
      const res = await fetch(api + '/user', { headers: headers(s.access_token) });
      if (!res.ok) return null;
      return toUser((await res.json()) as Record<string, unknown>, s.provider);
    },

    async signOut(): Promise<void> {
      const s = readJson<Session>(SESSION_KEY);
      writeJson(SESSION_KEY, null);
      if (s) await post('/logout', {}, s.access_token).catch(() => undefined);
    },

    /**
     * Supprime le compte sur le serveur (fonction `delete-account` de Supabase : partie, profil, compte de connexion,
     * jeton Apple révoqué). « unavailable » : la fonction n'est pas encore installée sur le serveur (le jeu efface alors
     * seulement la partie en ligne, comme avant) ; « error » : hors ligne ou refus (rien n'est effacé).
     */
    async deleteAccount(): Promise<'deleted' | 'unavailable' | 'error'> {
      try {
        const s = await session();
        if (!s) return 'error';
        const res = await fetch(url.replace(/\/+$/, '') + '/functions/v1/delete-account', {
          method: 'POST',
          headers: headers(s.access_token),
          body: JSON.stringify({ apple_refresh_token: readJson<string>(APPLE_TOKEN_KEY) ?? undefined }),
        });
        if (res.status === 404) return 'unavailable';
        if (!res.ok) return 'error';
        writeJson(SESSION_KEY, null);
        writeJson(APPLE_TOKEN_KEY, null);
        return 'deleted';
      } catch {
        return 'error';
      }
    },
  };
}
