// Chances d'invocation (affichées aux joueurs, obligation Apple / Google).
import type { Rarity } from '../types';

export const SUMMON_RATES: Record<Rarity, number> = {
  common: 0.45,
  rare: 0.35,
  epic: 0.165,
  legendary: 0.035,
};

/** Un Légendaire est garanti au plus tard à cette invocation (le compteur repart à zéro à chaque Légendaire). */
export const LEGENDARY_PITY = 40;
/**
 * Liste de vœux (29/11/2026, demande du propriétaire : rendre la progression moins dépendante de la chance) : jusqu'à
 * WISHLIST_SIZE Légendaires déjà découverts, choisis par le joueur ; tant qu'elle n'est pas vide, chaque Légendaire du
 * portail NORMAL sort parmi eux (à parts égales). Le portail spécial garde ses héros mis en avant.
 */
export const WISHLIST_SIZE = 4;
/**
 * Le favori de la liste de vœux (29/11/2026, décision du propriétaire, pour que la chance pèse moins que l'argent) :
 * la liste ne compte que COMPLÈTE (WISHLIST_SIZE noms ; avant, un seul nom donnait 100 % de ce héros), et parmi ses
 * Légendaires, le favori sort au plus tard au FAVORITE_GUARANTEE-ième (les autres fois, les 4 à parts égales).
 */
export const FAVORITE_GUARANTEE = 3;

/**
 * Invocation simple : seulement des Communs et des Rares, pour nourrir les fusions.
 * Gagnée en jouant (butin, quêtes), jamais vendue.
 */
export const BASIC_SUMMON_RATES: Partial<Record<Rarity, number>> = {
  common: 0.6,
  rare: 0.4,
};

/** Les trois portails : simple (Communs et Rares), normal, et spécial (le groupe mis en avant). */
export type SummonKind = 'basic' | 'normal' | 'featured';

/**
 * Le portail spécial (demande du propriétaire, 27/11/2026) : même prix, mêmes chances par rareté et même compteur de
 * Légendaire garanti que le portail normal ; seuls les Légendaires changent : on les tire parmi `heroes` (tous à parts
 * égales) au lieu de tous les Légendaires. Les Épiques, Rares et Communs sont ceux du portail normal.
 * Calendrier d'événements (29/11/2026, décision du propriétaire) : le portail change tout seul tous les EVENT_PERIOD_DAYS
 * jours, en tournant dans BANNER_CYCLE (un an d'avance sans rien faire) ; chaque période est un nouvel événement (la
 * zone d'Événement repart à la difficulté 1 et change de clans). Nom de chaque groupe : `banner.<id>` (src/game/i18n.ts).
 */
export interface FeaturedBanner {
  id: string;
  /** Les héros mis en avant : tous Légendaires (vérifié par tests/portail-special.test.ts). */
  heroes: readonly string[];
  /** La lumière du portail au repos : [principale, claire, profonde], puis les éclats qui tournent autour. */
  tone: readonly [string, string, string];
  sparks: readonly string[];
}

/** Les groupes du portail spécial, dans l'ordre du calendrier. */
export const BANNER_CYCLE: readonly FeaturedBanner[] = [
  // Elvyn (eau), Brasyr (feu), Rocvar (terre), Venthys (vent) : les 4 dragons ; braise et or, un éclat par élément
  { id: 'dragons-2711', heroes: ['angels-6', 'dragon-feu', 'dragon-terre', 'dragon-vent'], tone: ['#ff6a1f', '#ffe08a', '#4a1204'], sparks: ['#5fc8ff', '#ff5a2a', '#9be05a', '#ffd34a'] },
  // le feu : Kael, Sable, Brasyr
  { id: 'braises', heroes: ['assassins-2', 'assassins-3', 'dragon-feu'], tone: ['#ff4d1f', '#ffc06a', '#3d0c02'], sparks: ['#ff5a2a', '#ff9a3c', '#ffd34a'] },
  // le vent : Orin, Eldra, Venthys
  { id: 'tempete', heroes: ['mages-3', 'mages-8', 'dragon-vent'], tone: ['#3fd68c', '#d9ffe9', '#0b3a26'], sparks: ['#9be05a', '#5fe0a0', '#e9fff4'] },
  // l'eau : Ilian, Elvyn
  { id: 'marees', heroes: ['angels-2', 'angels-6'], tone: ['#2f8cff', '#cdeaff', '#06244a'], sparks: ['#5fc8ff', '#9ad8ff', '#e6f6ff'] },
  // la terre : Dardane, Soyane, Rocvar
  { id: 'roche', heroes: ['angels-11', 'myths-10', 'dragon-terre'], tone: ['#c99a3a', '#fff0c2', '#3a2a08'], sparks: ['#9be05a', '#d9b86a', '#fff0c2'] },
  // un champion par élément : Kael, Orin, Ilian, Dardane
  { id: 'champions', heroes: ['assassins-2', 'mages-3', 'angels-2', 'angels-11'], tone: ['#ffc83a', '#fff4c2', '#4a3204'], sparks: ['#ff5a2a', '#9be05a', '#5fc8ff', '#d9b86a'] },
  // les autres : Sable, Eldra, Elvyn, Soyane
  { id: 'ombres', heroes: ['assassins-3', 'mages-8', 'angels-6', 'myths-10'], tone: ['#9a5cff', '#e6d6ff', '#24104a'], sparks: ['#c49aff', '#ff7ad9', '#7ad7ff'] },
];

/** Le premier portail du calendrier (les dragons) s'est ouvert le 27/11/2026. */
export const EVENT_CALENDAR_START = Date.UTC(2026, 10, 27);
export const EVENT_PERIOD_DAYS = 14;

/** Le numéro de la période (0 = les dragons du 27/11/2026). */
export function eventPeriod(at: number): number {
  return Math.max(0, Math.floor((at - EVENT_CALENDAR_START) / (EVENT_PERIOD_DAYS * 86_400_000)));
}

/** Le portail spécial ouvert à ce moment. */
export function bannerAt(at: number): FeaturedBanner {
  return BANNER_CYCLE[eventPeriod(at) % BANNER_CYCLE.length]!;
}

/** L'événement en cours : un identifiant par période (le même groupe revient, mais c'est un nouvel événement). */
export function eventIdAt(at: number): string {
  const p = eventPeriod(at);
  return p === 0 ? BANNER_CYCLE[0]!.id : `${bannerAt(at).id}#${p}`;
}

/** La fin de la période en cours (ms). */
export function eventEndsAt(at: number): number {
  return EVENT_CALENDAR_START + (eventPeriod(at) + 1) * EVENT_PERIOD_DAYS * 86_400_000;
}
