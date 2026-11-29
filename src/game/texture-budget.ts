// Plafond de mémoire des dessins (moteur de combat unique, 29/11/2026). Le jeu Phaser vit toute la durée de l'appli :
// les dessins déjà chargés restent en mémoire d'un combat à l'autre (plus de rechargement). Au-delà du plafond, on
// retire d'abord ceux qu'on n'a pas vus depuis le plus longtemps. Règle pure (testée : tests/moteur-unique.test.ts) ;
// c'est stage.ts qui l'applique.

/** 64 Mo de dessins retirables au plus (une planche de personnage pèse au plus 2048 × 512 × 4 = 4,2 Mo). */
export const TEXTURE_BUDGET = 64 * 1024 * 1024;

export interface TexInfo {
  key: string;
  /** Mémoire occupée sur la carte graphique (largeur × hauteur × 4). */
  bytes: number;
  /** Dernière fois que l'écran affiché s'en est servi (plus grand = plus récent). */
  lastUsed: number;
}

/** Les dessins propres à un combat : planches des personnages (`hd-`), effets (`hdfx-`), têtes (`tete-`, `v-`) et
 * décors (`vxf-`). Les dessins communs (lueur, éclats, pictos, boutons) restent toujours. */
export function isEvictable(key: string): boolean {
  if (key === 'hd-glow' || key.startsWith('hd-shard-')) return false;
  return ['hd-', 'hdfx-', 'tete-', 'v-', 'vxf-'].some((p) => key.startsWith(p));
}

/** Les dessins à retirer pour revenir sous le plafond : les plus anciens d'abord, jamais ceux de `keep` (l'écran
 * affiché) ni les dessins communs. Si on ne peut pas descendre sous le plafond, on retire ce qu'on peut. */
export function toEvict(textures: TexInfo[], keep: ReadonlySet<string>, budget = TEXTURE_BUDGET): string[] {
  const pool = textures.filter((t) => isEvictable(t.key));
  let total = pool.reduce((sum, t) => sum + t.bytes, 0);
  const out: string[] = [];
  for (const t of [...pool].sort((a, b) => a.lastUsed - b.lastUsed)) {
    if (total <= budget) break;
    if (keep.has(t.key)) continue;
    out.push(t.key);
    total -= t.bytes;
  }
  return out;
}
