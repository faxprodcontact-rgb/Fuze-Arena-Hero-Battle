// Version minimum des applications iPhone / Android (29/11/2026).
// Le site de test se met à jour tout seul (updater.ts), mais pas les applications : elles gardent la version avec
// laquelle elles ont été fabriquées, jusqu'à ce que le joueur installe la nouvelle (TestFlight, APK, plus tard les
// magasins). Le jour où une vieille version devient dangereuse (sauvegarde, serveur), on monte le numéro de
// `public/min-version.json` (ex. {"min": "0.81.0"}) et on publie : les applis plus vieilles demandent la mise à jour.
// Sans réseau, réponse illisible ou sur le site : on ne bloque jamais.

/** Le site de test, où `min-version.json` est publié avec le jeu (branche gh-pages). */
const MIN_URL = 'https://faxprodcontact-rgb.github.io/Fuze-Arena-Hero-Battle/min-version.json';

/** Le lien de l'application Android d'essai (docs : CLAUDE.md, « Application Android »). */
export const APK_URL = 'https://github.com/faxprodcontact-rgb/Fuze-Arena-Hero-Battle/releases/download/android/Fuze-Arena.apk';

/** `v` est-elle plus vieille que `min` ? (chiffre par chiffre : 0.80.10 est plus récente que 0.80.9) */
export function versionBelow(v: string, min: string): boolean {
  const a = v.split('.').map((n) => Number(n) || 0);
  const b = min.split('.').map((n) => Number(n) || 0);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    if (x !== y) return x < y;
  }
  return false;
}

/** Dans l'application iPhone / Android (Capacitor pose `window.Capacitor` avant le jeu). */
export function nativePlatform(): 'ios' | 'android' | null {
  const cap = (globalThis as { Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string } }).Capacitor;
  if (cap?.isNativePlatform?.() !== true) return null;
  return cap.getPlatform?.() === 'android' ? 'android' : 'ios';
}

/** Cette application est-elle trop vieille pour continuer ? (false au moindre doute) */
export async function mustUpdate(version: string): Promise<boolean> {
  if (!nativePlatform()) return false;
  try {
    const res = await fetch(`${MIN_URL}?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return false;
    const { min } = (await res.json()) as { min?: unknown };
    return typeof min === 'string' && versionBelow(version, min);
  } catch {
    return false;
  }
}
