// Points rouges : « il y a quelque chose à faire ici ».
import {
  ARENA_FREE_TICKETS, DAILY_CHESTS, DAILY_QUESTS,
  GUILD_BOSS_ATTEMPTS, UNLOCKS, WEEKLY_CHESTS, WEEKLY_QUESTS, type Feature,
} from '../../core/data/modes';
import { canFuseNow, dungeonAttemptsLeft, eventOf, eventTriesLeft, missionEnd, passLevel, questPoints } from '../state/actions';
import { canLevelUp, heroByUid, idlePreview, isUnlocked } from '../state/selectors';
import { now } from '../state/store';
import type { PlayerState } from '../state/types';

export function isNew(s: PlayerState, f: Feature): boolean {
  return isUnlocked(s, f) && !s.seen.includes(f);
}

export const dots = {
  campaign: (s: PlayerState) => idlePreview(s).hours >= 2 || s.daily.fastLoot === 0,
  // un héros de la section à monter, ou n'importe quel héros qu'on peut fusionner (30/11)
  heroes: (s: PlayerState) =>
    s.formation.some(([uid]) => {
      const h = heroByUid(s, uid);
      return !!h && canLevelUp(s, h);
    }) || dots.fusion(s),
  /** Au moins un héros peut être fusionné tout de suite (pastille sur Fusion et sur ces héros, 30/11). */
  fusion: (s: PlayerState) => s.heroes.some((h) => canFuseNow(h.uid)),
  summon: (s: PlayerState) => s.wallet.scrolls >= 1 || s.wallet.basicScrolls >= 1 || s.wallet.redScrolls >= 1,
  missions: (s: PlayerState) =>
    s.daily.missions.some((m) => !m.claimed && (!m.startedAt || now() >= missionEnd(m))),
  dungeons: (s: PlayerState) => (['gold', 'essence', 'gear'] as const).some((k) => dungeonAttemptsLeft(s, k) > 0),
  // Événement : une partie en cours (un bonus à choisir, un niveau à jouer) ou un essai du jour à prendre
  event: (s: PlayerState) => !!eventOf(s).run || eventTriesLeft(s) > 0,
  arena: (s: PlayerState) => s.daily.arenaFights < ARENA_FREE_TICKETS,
  tower: () => false,
  adventure: (s: PlayerState) =>
    (['tower', 'missions', 'dungeons', 'event', 'arena'] as const).some(
      (f) => isUnlocked(s, f) && (isNew(s, f) || dots[f](s)),
    ),
  guild: (s: PlayerState) =>
    isUnlocked(s, 'guild') && (isNew(s, 'guild') || !s.guild.joined || s.daily.guildAttempts < GUILD_BOSS_ATTEMPTS),
  quests: (s: PlayerState) => {
    const claimable = (defs: typeof DAILY_QUESTS, box: { quests: Record<string, number>; claimed: string[] }) =>
      defs.some((q) => !box.claimed.includes(q.id) && (box.quests[q.id] ?? 0) >= q.goal);
    const chests = (kind: 'daily' | 'weekly', list: typeof DAILY_CHESTS, done: number[]) =>
      list.some((c, i) => !done.includes(i) && questPoints(kind) >= c.points);
    return claimable(DAILY_QUESTS, s.daily) || claimable(WEEKLY_QUESTS, s.weekly)
      || chests('daily', DAILY_CHESTS, s.daily.chests) || chests('weekly', WEEKLY_CHESTS, s.weekly.chests);
  },
  pass: (s: PlayerState) => {
    const level = passLevel(s);
    for (let i = 0; i < level; i++) {
      if (!s.pass.claimedFree.includes(i)) return true;
      if (s.shop.passPremium && !s.pass.claimedPremium.includes(i)) return true;
    }
    return false;
  },
};

export const ADVENTURE_ORDER: Exclude<Feature, 'guild'>[] = ['tower', 'missions', 'dungeons', 'event', 'arena'];

/**
 * Les points rouges des onglets du bas (29/11/2026, retouches Unslop validées par le propriétaire) : seulement ce qui
 * se récupère tout de suite, ou un mode qui vient de s'ouvrir. Les essais du jour (donjons, arène, boss de
 * guilde) n'allument plus l'onglet : ils l'allumaient presque toujours, et plus rien ne ressortait. Dans l'écran
 * Aventure, chaque mode garde son propre point (`dots`), pour aider à choisir.
 */
export const tabDots = {
  campaign: dots.campaign,
  heroes: dots.heroes,
  summon: dots.summon,
  adventure: (s: PlayerState) =>
    ADVENTURE_ORDER.some((f) => isNew(s, f))
    || s.daily.missions.some((m) => !m.claimed && !!m.startedAt && now() >= missionEnd(m)),
  guild: (s: PlayerState) => isNew(s, 'guild'),
};
export { UNLOCKS };
