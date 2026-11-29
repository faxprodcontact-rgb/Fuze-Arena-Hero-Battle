// Combats courts et coups forts (29/11/2026, décision du propriétaire) : quand un combattant a pris du retard à l'écran,
// ses deux attaques de base en attente sont montrées en UN seul geste avec la somme des dégâts (merge-hits.ts).
import { describe, expect, it } from 'vitest';
import type { BattleEvent, Hit } from '../src/core/battle/types';
import { MERGE_MAX, absorb, canAbsorb, holdsRules, mergeHit, type Pending } from '../src/game/merge-hits';

const attack = (source: string, hit: Partial<Hit> & { target: string }): BattleEvent => ({
  type: 'attack',
  source,
  hit: { kind: 'damage', amount: 100, ...hit },
});
const pending = (e: BattleEvent): Pending => ({ e, speed: 1 });
const hitOf = (p: Pending) => (p.e as Extract<BattleEvent, { type: 'attack' }>).hit;

describe('regroupement des attaques', () => {
  it('deux attaques de base, même auteur, même cible : un seul coup, la somme des dégâts', () => {
    const p = pending(attack('h1', { target: 'm1', amount: 1200 }));
    expect(absorb(p, attack('h1', { target: 'm1', amount: 900, crit: true, advantage: true }))).toBe(true);
    expect(hitOf(p)).toMatchObject({ target: 'm1', kind: 'damage', amount: 2100, crit: true, advantage: true });
    expect(p.merged).toBe(2);
    expect(MERGE_MAX).toBe(2);
  });

  it('un étourdissement de l’un des deux coups reste', () => {
    const p = pending(attack('h1', { target: 'm1', stun: true }));
    absorb(p, attack('h1', { target: 'm1' }));
    expect(hitOf(p).stun).toBe(true);
  });

  it('raté + dégâts = les dégâts ; raté + raté = raté ; soin + soin = la somme', () => {
    expect(mergeHit({ target: 'm1', kind: 'miss', amount: 0 }, { target: 'm1', kind: 'damage', amount: 500 }))
      .toMatchObject({ kind: 'damage', amount: 500 });
    expect(mergeHit({ target: 'm1', kind: 'damage', amount: 500 }, { target: 'm1', kind: 'miss', amount: 0 }))
      .toMatchObject({ kind: 'damage', amount: 500 });
    expect(mergeHit({ target: 'm1', kind: 'miss', amount: 0 }, { target: 'm1', kind: 'miss', amount: 0 })?.kind).toBe('miss');
    expect(mergeHit({ target: 'h2', kind: 'heal', amount: 300 }, { target: 'h2', kind: 'heal', amount: 200 }))
      .toMatchObject({ kind: 'heal', amount: 500 });
    expect(mergeHit({ target: 'h2', kind: 'heal', amount: 300 }, { target: 'h2', kind: 'damage', amount: 200 })).toBeNull();
    expect(mergeHit({ target: 'm1', kind: 'status', amount: 0, status: 'burn' }, { target: 'm1', kind: 'status', amount: 0, status: 'burn' })).toBeNull();
  });

  it('pas de regroupement : autre cible, autre auteur, une spéciale, une troisième attaque', () => {
    const p = pending(attack('h1', { target: 'm1' }));
    expect(absorb(p, attack('h1', { target: 'm2' }))).toBe(false);
    expect(absorb(p, attack('h2', { target: 'm1' }))).toBe(false);
    const skill: BattleEvent = { type: 'skill', source: 'h1', skill: { id: 'x' } as never, hits: [{ target: 'm1', kind: 'damage', amount: 1 }] };
    expect(absorb(p, skill)).toBe(false);
    expect(absorb(pending(skill), attack('h1', { target: 'm1' }))).toBe(false);
    expect(hitOf(p).amount).toBe(100);
    expect(absorb(p, attack('h1', { target: 'm1' }))).toBe(true);
    expect(absorb(p, attack('h1', { target: 'm1' }))).toBe(false);
    expect(hitOf(p).amount).toBe(200);
  });

  it('une attente peut encore absorber : seulement une attaque seule', () => {
    const p = pending(attack('h1', { target: 'm1' }));
    expect(canAbsorb(p)).toBe(true);
    absorb(p, attack('h1', { target: 'm1' }));
    expect(canAbsorb(p)).toBe(false);
    expect(canAbsorb(pending({ type: 'skill', source: 'h1', skill: { id: 'x' } as never, hits: [] }))).toBe(false);
  });

  it('le coup d’avant n’est pas modifié (un nouvel objet)', () => {
    const first = attack('h1', { target: 'm1', amount: 100 });
    const p = pending(first);
    absorb(p, attack('h1', { target: 'm1', amount: 50 }));
    expect((first as Extract<BattleEvent, { type: 'attack' }>).hit.amount).toBe(100);
    expect(p.e).not.toBe(first);
  });
});

describe('les règles attendent-elles l’écran ?', () => {
  const skill: BattleEvent = { type: 'skill', source: 'h1', skill: { id: 'x' } as never, hits: [{ target: 'm1', kind: 'damage', amount: 1 }] };
  it('non : file vide, une attaque seule, une spéciale seule', () => {
    expect(holdsRules([])).toBe(false);
    expect(holdsRules([pending(attack('h1', { target: 'm1' }))])).toBe(false);
    expect(holdsRules([pending(skill)])).toBe(false);
  });
  it('oui : une attaque qui en montre déjà deux, ou deux coups en file (jamais 3 coups d’affilée)', () => {
    const full = pending(attack('h1', { target: 'm1' }));
    absorb(full, attack('h1', { target: 'm1' }));
    expect(holdsRules([full])).toBe(true);
    expect(holdsRules([pending(skill), pending(attack('h1', { target: 'm1' }))])).toBe(true);
    expect(holdsRules([pending(attack('h1', { target: 'm1' })), pending(attack('h1', { target: 'm2' }))])).toBe(true);
  });
});
