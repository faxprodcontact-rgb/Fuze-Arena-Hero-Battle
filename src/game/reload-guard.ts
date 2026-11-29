// Recharger le jeu après la reprise de la partie du compte (main.tsx), sans jamais boucler : pas deux rechargements en
// moins de 30 s. (29/11 : avant, une seule fois par session ; une seconde reprise remplaçait la partie sans recharger,
// sous un combat ou une fenêtre ouverte.)
const KEY = 'fuze-cloud-reload';
const GAP = 30_000;

/** Peut-on recharger maintenant ? (note l'heure si oui ; stockage indisponible : non, par prudence) */
export function allowReload(store: Pick<Storage, 'getItem' | 'setItem'>, now: number): boolean {
  try {
    const saved = store.getItem(KEY);
    if (saved !== null && now - Number(saved) < GAP) return false;
    store.setItem(KEY, String(now));
    return true;
  } catch {
    return false;
  }
}
