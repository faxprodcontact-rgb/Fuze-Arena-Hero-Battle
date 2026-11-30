// Plafond de mémoire des dessins (moteur de combat unique, 29/11/2026). Le jeu Phaser vit toute la durée de l'appli :
// les dessins déjà chargés restent en mémoire d'un combat à l'autre (plus de rechargement). Au-delà du plafond, on
// retire d'abord ceux qu'on n'a pas vus depuis le plus longtemps (tests/moteur-unique.test.ts).
//
// Chaque scène charge ses dessins par `needImage` : on sait ainsi TOUS ceux dont l'écran affiché se sert (personnages,
// têtes, effets, décor), même ceux déjà en mémoire ; ceux-là ne sont jamais retirés. stage.ts appelle `noteTextures`
// quand la scène a fini de se préparer.
import type Phaser from 'phaser';

/** 48 Mo de dessins retirables au plus quand un écran du jeu s'affiche (une planche de personnage pèse au plus
 * 2048 × 512 × 4 = 4,2 Mo) ; 64 Mo jusqu'au 30/11 : un iPhone a manqué de mémoire dans les menus (TestFlight). */
export const TEXTURE_BUDGET = 48 * 1024 * 1024;

/** Quand le jeu dort (menus, préparation, héros…), on n'en garde que ça : ceux du dernier écran d'abord, jamais les
 * planches des spéciales (30/11 : dans les menus, l'iPhone gardait les dessins de plusieurs combats et manquait de
 * mémoire : personnages qui disparaissent, écran figé, jeu relancé, pastilles rouges dessinées en noir). */
export const REST_BUDGET = 24 * 1024 * 1024;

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
  return ['hd-', 'hds-', 'hdfx-', 'tete-', 'v-', 'vxf-'].some((p) => key.startsWith(p));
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

/** Les dessins à retirer quand le jeu s'endort : toutes les planches des spéciales, puis les plus anciens au-delà de
 * REST_BUDGET (ceux du dernier écran restent les derniers retirés). */
export function toRest(textures: TexInfo[], budget = REST_BUDGET): string[] {
  const special = textures.filter((t) => t.key.startsWith('hds-')).map((t) => t.key);
  const rest = textures.filter((t) => !t.key.startsWith('hds-'));
  return [...special, ...toEvict(rest, new Set(), budget)];
}

/** Ce dont needImage / noteTextures se servent dans une scène (un objet simple suffit pour les tests). */
type SceneLike = Pick<Phaser.Scene, 'textures' | 'load'>;

/** Les dessins demandés par chaque scène, et quand une scène affichée s'en est servi pour la dernière fois. */
const wanted = new WeakMap<object, Set<string>>();
const lastUsed = new Map<string, number>();
let clock = 0;

/** Charge un dessin propre au combat, s'il n'est pas déjà en mémoire, et le note comme utilisé par cette scène. */
export function needImage(scene: SceneLike, key: string, url: string): void {
  let set = wanted.get(scene);
  if (!set) wanted.set(scene, (set = new Set()));
  set.add(key);
  if (!scene.textures.exists(key)) scene.load.image(key, url);
}

/** Un dessin dont la scène ne se sert plus (la planche d'une spéciale, retirée après le sort : hd-fight.ts). */
export function forgetImage(scene: SceneLike, key: string): void {
  wanted.get(scene)?.delete(key);
  lastUsed.delete(key);
}

function bytesOf(scene: SceneLike, key: string): number {
  return scene.textures.get(key).source.reduce((sum, s) => sum + s.width * s.height * 4, 0);
}

/** Le jeu s'endort (plus aucune scène affichée) : on allège les dessins gardés (toRest). Renvoie les dessins retirés. */
export function restTextures(textures: Pick<Phaser.Textures.TextureManager, 'getTextureKeys' | 'get' | 'remove'>, budget = REST_BUDGET): string[] {
  const list = textures.getTextureKeys().map((key) => ({
    key, bytes: textures.get(key).source.reduce((sum, s) => sum + s.width * s.height * 4, 0), lastUsed: lastUsed.get(key) ?? 0,
  }));
  const out = toRest(list, budget);
  for (const k of out) {
    textures.remove(k);
    lastUsed.delete(k);
  }
  return out;
}

/** La scène est prête : ses dessins deviennent les plus récents, puis on retire les plus anciens au-delà du plafond.
 * Renvoie les dessins retirés. */
export function noteTextures(scene: SceneLike, budget = TEXTURE_BUDGET): string[] {
  const keep = wanted.get(scene) ?? new Set<string>();
  clock++;
  for (const k of keep) lastUsed.set(k, clock);
  const list = scene.textures.getTextureKeys().map((key) => ({ key, bytes: bytesOf(scene, key), lastUsed: lastUsed.get(key) ?? 0 }));
  const out = toEvict(list, keep, budget);
  for (const k of out) {
    scene.textures.remove(k);
    lastUsed.delete(k);
  }
  return out;
}
