// Liste de vœux et aide discrète en cas de blocage (29/11).
import { describe, expect, it } from 'vitest';
import { STUCK_HELP, stuckEase } from '../src/core/data/campaign';
import { HEROES } from '../src/core/data/heroes';
import { FAVORITE_GUARANTEE, WISHLIST_SIZE } from '../src/core/data/summon';
import { createRng } from '../src/core/rng';
import { summonOne } from '../src/core/summon';
import {
  campaignBattle, campaignPlan, finishBattle, setWishFavorite, toggleWish, wishCandidates, wishFavorite,
} from '../src/game/state/actions';
import { fresh, getState, replaceState, update } from '../src/game/state/store';

const legends = HEROES.filter((h) => h.rarity === 'legendary').map((h) => h.id);

describe('liste de vœux', () => {
  it('liste complète (4 noms) : les Légendaires du portail normal sortent de la liste', () => {
    const rng = createRng(3);
    const st = { pity: 0 };
    const wish = legends.slice(0, WISHLIST_SIZE);
    let n = 0;
    for (let i = 0; i < 4000; i++) {
      const d = summonOne(st, rng, wish);
      if (d.rarity === 'legendary') { n++; expect(wish).toContain(d.id); }
    }
    expect(n).toBeGreaterThan(50);
  });

  it('liste incomplète : elle ne compte pas (avant, un seul nom donnait 100 % de ce héros)', () => {
    const rng = createRng(4);
    const st = { pity: 0 };
    const seen = new Set<string>();
    for (let i = 0; i < 8000; i++) {
      const d = summonOne(st, rng, legends.slice(0, 1));
      if (d.rarity === 'legendary') seen.add(d.id);
    }
    expect(seen.size).toBeGreaterThan(1);
  });

  it('le favori sort au plus tard au 3e Légendaire (29/11, décision du propriétaire)', () => {
    const rng = createRng(5);
    const st: { pity: number; sinceFavorite?: number } = { pity: 0 };
    const wish = legends.slice(0, WISHLIST_SIZE);
    const fav = wish[2]!;
    let streak = 0;
    let favs = 0;
    for (let i = 0; i < 20000; i++) {
      const d = summonOne(st, rng, wish, fav);
      if (d.rarity !== 'legendary') continue;
      if (d.id === fav) { favs++; streak = 0; } else streak++;
      expect(streak).toBeLessThan(FAVORITE_GUARANTEE);
    }
    expect(favs).toBeGreaterThan(100);
  });

  it('le favori : un héros de la liste, le premier par défaut', () => {
    const s = fresh(Date.now());
    s.named = true;
    s.discovered = legends.slice(0, 6);
    replaceState(s);
    for (let i = 0; i < WISHLIST_SIZE; i++) toggleWish(legends[i]!);
    expect(wishFavorite()).toBe(legends[0]);
    expect(setWishFavorite(legends[5]!)).toBe(false); // pas dans la liste
    expect(setWishFavorite(legends[2]!)).toBe(true);
    expect(wishFavorite()).toBe(legends[2]);
    toggleWish(legends[2]!); // retiré de la liste : le favori redevient le premier
    expect(wishFavorite()).toBe(legends[0]);
  });

  it('seulement des Légendaires découverts, 4 au plus', () => {
    const s = fresh(Date.now());
    s.named = true;
    s.discovered = legends.slice(0, 6);
    replaceState(s);
    expect(wishCandidates()).toEqual(legends.slice(0, 6));
    expect(toggleWish(legends[7]!)).toBe(false); // pas découvert
    for (let i = 0; i < WISHLIST_SIZE; i++) expect(toggleWish(legends[i]!)).toBe(true);
    expect(toggleWish(legends[5]!)).toBe(false); // liste pleine
    expect(toggleWish(legends[0]!)).toBe(true); // retiré
    expect(getState().wishlist).toEqual(legends.slice(1, WISHLIST_SIZE));
  });
});

describe('aide discrète en cas de blocage', () => {
  it('rien sans défaite ni le premier jour, puis un peu chaque jour, plafonné', () => {
    expect(stuckEase(10, 0)).toBe(1);
    expect(stuckEase(0.5, 3)).toBe(1);
    expect(stuckEase(STUCK_HELP.graceDays + 2, 1)).toBeCloseTo(1 - 2 * STUCK_HELP.perDay);
    expect(stuckEase(99, 1)).toBeCloseTo(1 - STUCK_HELP.max);
  });

  it('les monstres du niveau bloqué faiblissent avec les jours, et redeviennent normaux au niveau suivant', () => {
    const s = fresh(Date.now());
    s.named = true;
    replaceState(s);
    const hp = () => campaignBattle().waves.flat().reduce((t, u) => t + u.maxHp, 0);
    const base = hp();
    const req = campaignBattle();
    finishBattle(req, { win: false, damage: 0, alive: 0, heroHp: {}, inputs: [] });
    expect(hp()).toBe(base); // le jour même : rien
    update((st) => void (st.timeShift += 4 * 86_400_000));
    expect(hp()).toBeLessThan(base);
    expect(campaignPlan().waves.flat().reduce((t, u) => t + u.maxHp, 0)).toBe(hp());
    finishBattle(campaignBattle(), { win: true, damage: 0, alive: 1, heroHp: {}, inputs: [] });
    expect(getState().campaign.lost).toBe(0);
  });
});
