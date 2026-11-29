// Invocations : tirage de la rareté, puis d'un héros de cette rareté.
import { HEROES, heroDef } from './data/heroes';
import {
  BASIC_SUMMON_RATES, FAVORITE_GUARANTEE, FEATURED_BANNER, LEGENDARY_PITY, SUMMON_RATES, WISHLIST_SIZE, type FeaturedBanner,
} from './data/summon';
import { pick, type Rng } from './rng';
import { RARITIES, type HeroDef, type Rarity } from './types';

export interface SummonState {
  /** Invocations faites depuis le dernier Légendaire (le même compteur pour le portail normal et le spécial). */
  pity: number;
  /** Légendaires de la liste de vœux sortis depuis le dernier favori (portail normal seulement). */
  sinceFavorite?: number;
}

const BY_RARITY = new Map<Rarity, HeroDef[]>(
  RARITIES.map((r) => [r, HEROES.filter((h) => h.rarity === r)]),
);

export function rollRarity(rng: Rng): Rarity {
  let roll = rng();
  for (const rarity of RARITIES) {
    roll -= SUMMON_RATES[rarity];
    if (roll < 0) return rarity;
  }
  return 'common';
}

/** La rareté d'une invocation normale ou spéciale (avec le Légendaire garanti). */
function rollWithPity(state: SummonState, rng: Rng): Rarity {
  state.pity += 1;
  const rarity = state.pity >= LEGENDARY_PITY ? 'legendary' : rollRarity(rng);
  if (rarity === 'legendary') state.pity = 0;
  return rarity;
}

/** Les Légendaires de la liste de vœux qui existent et sont bien Légendaires (vide : tous les Légendaires). */
export function wishedLegends(wishlist: readonly string[] = []): HeroDef[] {
  const legends = BY_RARITY.get('legendary') ?? [];
  return legends.filter((h) => wishlist.includes(h.id));
}

/** La liste de vœux qui compte : complète (WISHLIST_SIZE Légendaires valables), sinon aucune. */
export function activeWishlist(wishlist: readonly string[] = []): HeroDef[] {
  const wished = wishedLegends(wishlist);
  return wished.length >= WISHLIST_SIZE ? wished : [];
}

/**
 * La part du favori parmi les Légendaires d'une liste complète, à la longue (pour la fenêtre des chances) : 1 sur le
 * nombre moyen de Légendaires entre deux favoris. Avec 4 noms et la garantie au 3e : 16/37 ≈ 43 % (les 3 autres ≈ 19 %).
 */
export function favoriteShare(size = WISHLIST_SIZE, guarantee = FAVORITE_GUARANTEE): number {
  const miss = (size - 1) / size;
  let expected = 0;
  for (let k = 0; k < guarantee; k++) expected += miss ** k;
  return 1 / expected;
}

/** Le favori d'une liste : `favorite` s'il en fait partie, sinon le premier de la liste. */
export function favoriteOf(wishlist: readonly string[], favorite?: string): string | undefined {
  return favorite && wishlist.includes(favorite) ? favorite : wishlist[0];
}

/**
 * Invocation normale : avec une liste de vœux complète, un Légendaire sort de la liste, et le favori au plus tard au
 * FAVORITE_GUARANTEE-ième (core/data/summon.ts).
 */
export function summonOne(state: SummonState, rng: Rng, wishlist: readonly string[] = [], favorite?: string): HeroDef {
  const rarity = rollWithPity(state, rng);
  const wished = rarity === 'legendary' ? activeWishlist(wishlist) : [];
  if (!wished.length) return pick(rng, BY_RARITY.get(rarity) ?? []);
  const fav = favoriteOf(wished.map((h) => h.id), favorite)!;
  const since = state.sinceFavorite ?? 0;
  const def = since >= FAVORITE_GUARANTEE - 1 ? heroDef(fav) : pick(rng, wished);
  state.sinceFavorite = def.id === fav ? 0 : since + 1;
  return def;
}

/** Les Légendaires du portail spécial (ceux de la liste qui existent et sont bien Légendaires). */
export function featuredLegends(banner: FeaturedBanner = FEATURED_BANNER): HeroDef[] {
  return banner.heroes.map(heroDef).filter((h) => h.rarity === 'legendary');
}

/** Invocation spéciale : comme la normale, mais un Légendaire est toujours un des héros mis en avant. */
export function summonFeatured(state: SummonState, rng: Rng, banner: FeaturedBanner = FEATURED_BANNER): HeroDef {
  const rarity = rollWithPity(state, rng);
  return pick(rng, rarity === 'legendary' ? featuredLegends(banner) : BY_RARITY.get(rarity) ?? []);
}

/** Invocation simple : un Commun ou un Rare. */
export function summonBasic(rng: Rng): HeroDef {
  const rarity: Rarity = rng() < (BASIC_SUMMON_RATES.common ?? 0) ? 'common' : 'rare';
  return pick(rng, BY_RARITY.get(rarity) ?? []);
}
