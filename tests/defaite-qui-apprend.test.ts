// La défaite qui apprend (29/11) : une cause sûre, et sa correction.
import { describe, expect, it } from 'vitest';
import { HEROES, heroDef } from '../src/core/data/heroes';
import { defeatCause, fixDefeat } from '../src/game/state/actions';
import { fresh, getState, replaceState } from '../src/game/state/store';
import type { Hero } from '../src/core/types';
import type { Slot } from '../src/core/battle/types';

const byRole = (role: string) => HEROES.find((h) => h.role === role && !h.id.startsWith('joker'))!.id;
function setup(heroes: [string, Slot | null][], cleared = 400) {
  const s = fresh(Date.now());
  s.named = true;
  s.campaign.cleared = cleared;
  s.wallet.gold = 0;
  s.wallet.essence = 0;
  s.heroes = heroes.map(([defId], i): Hero => ({ uid: i + 1, defId, stars: 5, level: 1 }));
  s.nextUid = heroes.length + 1;
  s.formation = heroes.flatMap(([, slot], i): [number, Slot][] => (slot === null ? [] : [[i + 1, slot]]));
  replaceState(s);
}

describe('la défaite qui apprend', () => {
  it('section incomplète : on la remplit', () => {
    setup([[byRole('protector'), 0], [byRole('marksman'), null], [byRole('healer'), null]]);
    expect(defeatCause()).toBe('notFull');
    fixDefeat('notFull');
    expect(getState().formation).toHaveLength(3);
  });
  it('pas de soigneur alors qu’on en a un : il prend la place du plus faible', () => {
    setup([[byRole('protector'), 0], [byRole('warrior'), 1], [byRole('marksman'), 3], [byRole('assassin'), 4], [byRole('support'), 2], [byRole('healer'), null]], 1200);
    expect(defeatCause()).toBe('noHealer');
    fixDefeat('noHealer');
    const roles = getState().formation.map(([u]) => heroDef(getState().heroes.find((h) => h.uid === u)!.defId).role);
    expect(roles).toContain('healer');
    expect(roles).toContain('protector');
    expect(getState().formation).toHaveLength(5);
  });
  it('mal placés : les costauds devant, les fragiles derrière', () => {
    setup([[byRole('protector'), 3], [byRole('marksman'), 0], [byRole('healer'), 4]], 0);
    expect(defeatCause()).toBe('misplaced');
    fixDefeat('misplaced');
    expect(defeatCause()).toBeNull();
    const tank = getState().formation.find(([u]) => u === 1)!;
    expect([0, 1]).toContain(tank[1]);
  });
  it('niveaux à monter quand l’or et l’essence le permettent ; sinon rien', () => {
    setup([[byRole('protector'), 0]], 0);
    expect(defeatCause()).toBeNull();
    const s = getState();
    s.wallet.gold = 1e6;
    s.wallet.essence = 1e6;
    replaceState(s);
    expect(defeatCause()).toBe('levelUp');
  });
});
