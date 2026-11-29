// Combats courts et coups forts (29/11/2026, décision du propriétaire) : quand un combattant a pris du retard à l'écran,
// ses deux attaques de base en attente sont montrées en UN seul geste avec la somme des dégâts (merge-hits.ts).
import { describe, expect, it } from 'vitest';
import type { BattleEvent, Hit } from '../src/core/battle/types';
import { Battle } from '../src/core/battle/engine';
import { heroToUnit } from '../src/core/battle/units';
import type { BattleSetup, Slot } from '../src/core/battle/types';
import { HEROES } from '../src/core/data/heroes';
import { campaignWaves } from '../src/core/stages';
import type { Hero } from '../src/core/types';
import { MAX_WAIT, MERGE_MAX, absorb, canAbsorb, enqueue, fits, mergeHit, type Pending } from '../src/game/merge-hits';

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

describe('un tour des règles tient-il dans les files ?', () => {
  const skill = (source: string): BattleEvent => ({ type: 'skill', source, skill: { id: 'x' } as never, hits: [{ target: 'm1', kind: 'damage', amount: 1 }] });
  const lanes = (entries: Record<string, Pending[]>) => new Map(Object.entries(entries));

  it('au plus un coup en attente par combattant (deux attaques regroupées comptent pour un)', () => {
    expect(MAX_WAIT).toBe(1);
    const waiting = () => lanes({ h1: [pending(attack('h1', { target: 'm1' }))] });
    expect(fits(waiting(), [attack('h1', { target: 'm1' })])).toBe(true); // elle rejoint celle qui attend
    expect(fits(waiting(), [attack('h1', { target: 'm2' })])).toBe(false);
    expect(fits(waiting(), [attack('h1', { target: 'm1' }), skill('h1')])).toBe(false); // attaque puis spéciale au même tour
    expect(fits(waiting(), [skill('h1'), attack('h1', { target: 'm1' })])).toBe(false); // spéciale touchée puis attaque
    expect(fits(lanes({ h1: [pending(skill('h1'))] }), [attack('h1', { target: 'm1' })])).toBe(false);
    expect(fits(waiting(), [attack('h2', { target: 'm1' }), skill('m3')])).toBe(true); // les autres ne gênent pas
  });

  it('une file vide accepte tout un tour (jamais bloqué)', () => {
    expect(fits(lanes({}), [skill('h1'), attack('h1', { target: 'm1' })])).toBe(true);
    expect(fits(lanes({ h1: [] }), [attack('h1', { target: 'm1' }), skill('h1')])).toBe(true);
  });

  it('vérifier ne change pas les files', () => {
    const l = lanes({ h1: [pending(attack('h1', { target: 'm1', amount: 100 }))] });
    fits(l, [attack('h1', { target: 'm1', amount: 50 })]);
    expect(l.get('h1')!.length).toBe(1);
    expect(hitOf(l.get('h1')![0]!).amount).toBe(100);
    expect(l.get('h1')![0]!.merged).toBeUndefined();
  });

  it('enqueue : rejoint l’attaque qui attend, sinon prend la suite', () => {
    const w: Pending[] = [];
    expect(enqueue(w, attack('h1', { target: 'm1' }), 1)).toBe(false);
    expect(enqueue(w, attack('h1', { target: 'm1' }), 1)).toBe(true);
    expect(enqueue(w, skill('h1'), 1)).toBe(false);
    expect(w.length).toBe(2);
  });

  // De vrais combats (moteur réel), un écran simplifié : un geste d'attaque dure 1,12 s, une spéciale 1,9 s ; à chaque
  // pas de 100 ms, chaque file commence son coup suivant si le combattant est libre ; un tour des règles qui ne tient pas
  // est gardé de côté jusqu'à ce qu'il tienne (comme fight-view.ts). Jamais plus d'un coup en attente chez un combattant
  // qui en avait déjà un (revue du 29/11 : attaque + spéciale au même tour en mettaient 3).
  it('vrais combats : jamais 2 coups en attente de plus derrière un coup qui attend déjà', () => {
    const epic = (element: string, role: string) =>
      (HEROES.find((h) => h.rarity === 'epic' && h.element === element && h.role === role) ?? HEROES.find((h) => h.element === element && h.role === role))!.id;
    const team: [string, Slot][] = [[epic('fire', 'protector'), 0], [epic('water', 'warrior'), 1], [epic('wind', 'support'), 2], [epic('earth', 'healer'), 3], [epic('earth', 'marksman'), 4]];
    let held = 0, merged = 0;
    for (let seed = 1; seed <= 25; seed++) {
      const setup: BattleSetup = { heroes: team.map(([defId, slot], i) => heroToUnit({ uid: i + 1, defId, stars: 4, level: 60 } as Hero, slot)), waves: campaignWaves(300), seed, auto: true };
      const battle = new Battle(setup);
      const waits = new Map<string, Pending[]>();
      const free = new Map<string, number>();
      let pendingStep: BattleEvent[] | null = null;
      for (let now = 0; now < 600_000 && !(battle.over && !pendingStep && [...waits.values()].every((w) => !w.length)); now += 100) {
        for (const [id, w] of waits) {
          if (w.length && now >= (free.get(id) ?? 0)) free.set(id, now + (w.shift()!.e.type === 'skill' ? 1900 : 1120));
        }
        const events: BattleEvent[] | null = pendingStep ?? (battle.over ? null : battle.step());
        if (!events) continue;
        if (!fits(waits, events)) {
          if (!pendingStep) held++;
          pendingStep = events;
          continue;
        }
        pendingStep = null;
        const before = new Map([...waits].map(([k, w]) => [k, w.length]));
        const touched = new Set<string>();
        for (const e of events) {
          if (e.type !== 'attack' && e.type !== 'skill') continue;
          const w = waits.get(e.source) ?? [];
          waits.set(e.source, w);
          touched.add(e.source);
          if (enqueue(w, e, 1)) merged++;
        }
        // une file qui avait déjà un coup en attente ne dépasse jamais MAX_WAIT
        for (const k of touched) if ((before.get(k) ?? 0) > 0) expect(waits.get(k)!.length, `combat ${seed}, ${k}`).toBeLessThanOrEqual(MAX_WAIT);
      }
      expect(battle.over, `combat ${seed} fini`).toBe(true);
    }
    // le mécanisme sert vraiment : des tours gardés de côté et des attaques regroupées
    expect(held).toBeGreaterThan(0);
    expect(merged).toBeGreaterThan(0);
  });
});
