// Combats courts et coups forts (29/11/2026, décision du propriétaire). Les règles du combat calculent chaque coup ;
// l'écran les montre un par un, chaque combattant dans sa file (fight-view.ts). Quand un combattant a pris du retard
// (son geste d'avant n'est pas fini, ou sa cible n'est pas à sa place), sa prochaine attaque de base contre la même
// cible rejoint celle qui attend : UN seul geste, la somme des dégâts. Aucun geste n'est accéléré, les règles restent
// exactes (même résultat, même rejeu par le serveur) ; le combat est seulement plus court à l'écran.
// Règle pure : tests/combats-courts.test.ts.
import type { BattleEvent, Hit } from '../core/battle/types';

/** Au plus deux attaques montrées en une. */
export const MERGE_MAX = 2;

/** Un coup qui attend dans la file d'un combattant ; `merged` : combien d'attaques il montre (1 par défaut). */
export interface Pending {
  e: BattleEvent;
  speed: number;
  merged?: number;
}

/** Deux touches sur la même cible vues comme une seule (null si elles ne vont pas ensemble). */
export function mergeHit(a: Hit, b: Hit): Hit | null {
  if (a.target !== b.target) return null;
  // un raté à côté d'un coup qui porte : on ne montre que le coup qui porte
  if (a.kind === 'miss' && b.kind === 'miss') return { ...a };
  if (a.kind === 'miss' && b.kind === 'damage') return { ...b };
  if (a.kind === 'damage' && b.kind === 'miss') return { ...a };
  if (a.kind !== b.kind || (a.kind !== 'damage' && a.kind !== 'heal' && a.kind !== 'shield')) return null;
  if (a.dot || b.dot) return null;
  return {
    ...a,
    amount: a.amount + b.amount,
    crit: a.crit || b.crit || undefined,
    advantage: a.advantage || b.advantage || undefined,
    stun: a.stun || b.stun || undefined,
  };
}

/** L'attente peut-elle encore recevoir une attaque ? (une attaque de base seule) */
export function canAbsorb(p: Pending): boolean {
  return p.e.type === 'attack' && (p.merged ?? 1) < MERGE_MAX;
}

/** Fait entrer l'attaque `next` dans le coup qui attend, si c'est possible (même auteur, même cible, au plus MERGE_MAX). */
export function absorb(waiting: Pending, next: BattleEvent): boolean {
  if (!canAbsorb(waiting) || next.type !== 'attack' || waiting.e.type !== 'attack') return false;
  if (next.source !== waiting.e.source) return false;
  const hit = mergeHit(waiting.e.hit, next.hit);
  if (!hit) return false;
  waiting.e = { ...waiting.e, hit };
  waiting.merged = (waiting.merged ?? 1) + 1;
  return true;
}
