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

/**
 * Au plus UN coup en attente par combattant (deux attaques regroupées comptent pour un) : jamais plus de 2 gestes
 * d'affilée en retard (29/11, le propriétaire : « les personnages tapent 3 fois d'affilée » quand on les laissait prendre
 * du retard). Revue du 29/11 : une attaque et une spéciale décidées au même tour des règles en mettaient 3 ; d'où `fits`.
 */
export const MAX_WAIT = 1;

/** Met un coup dans la file d'un combattant : il rejoint l'attaque qui attend si possible (renvoie vrai), sinon il suit. */
export function enqueue(wait: Pending[], e: BattleEvent, speed: number): boolean {
  const last = wait[wait.length - 1];
  if (last && absorb(last, e)) return true;
  wait.push({ e, speed });
  return false;
}

/**
 * Les coups d'un tour des règles tiennent-ils dans les files (sans les changer) ? Non si un combattant qui a déjà un coup
 * en attente en aurait plus de MAX_WAIT : l'écran garde alors ce tour de côté (fight-view.ts) et les règles attendent
 * qu'il commence son coup. Une file vide accepte tout le tour (sinon on pourrait rester bloqué).
 */
export function fits(lanes: ReadonlyMap<string, readonly Pending[]>, events: readonly BattleEvent[]): boolean {
  const sim = new Map<string, Pending[]>();
  for (const e of events) {
    if (e.type !== 'attack' && e.type !== 'skill') continue;
    let w = sim.get(e.source);
    if (!w) {
      const start = lanes.get(e.source) ?? [];
      if (!start.length) continue; // file vide : tout le tour passe
      w = start.map((p) => ({ ...p }));
      sim.set(e.source, w);
    }
    enqueue(w, e, 1);
    if (w.length > MAX_WAIT) return false;
  }
  return true;
}
