// Génère les vagues de monstres de n'importe quel niveau à partir d'une puissance visée.
// Même niveau = mêmes monstres pour tout le monde (le hasard part du numéro du niveau).
import { monsterToUnit } from './battle/units';
import type { Slot, UnitInit } from './battle/types';
import { stagePower } from './data/campaign';
import { SLOT_UNLOCK_STAGES, STAGES_PER_CHAPTER } from './data/economy';
import { BACK_MONSTERS, BOSS_ELEMENT, BOSSES, FRONT_MONSTERS, GUILD_BOSSES } from './data/monsters';
import { createRng, pick } from './rng';
import { ELEMENTS, type Element } from './types';

/**
 * Réglage de la force des monstres : une section dont la force vaut exactement la puissance demandée
 * gagne environ 2 fois sur 3 (réglé par simulations/combat.ts).
 */
export const BALANCE = {
  // (28/11 : 1.1 → 1.25, réglé sur les vraies sections du joueur simulé : à puissance égale, on gagne le plus souvent)
  monsterScale: 1.25,
  /** Plus il y a de vagues, plus chacune est légère : les héros doivent tenir jusqu'au bout. */
  waveExponent: 0.3, // (28/11 : 0.35 → 0.3, mesuré niveau par niveau sur un chapitre : le plus plat)
  /** Force du boss par rapport à un monstre normal, multipliée par le nombre de héros. */
  bossFactor: 0.2,
  /**
   * (28/11) L'attaque et la vie des boss (campagne, tour, donjons, Événement ; pas le boss de guilde) : leurs sorts
   * frappent souvent toute l'équipe, avec l'attaque pleine ils faisaient d'une fin de région un mur (le joueur simulé
   * restait 60 jours devant le dragon du niveau 480). Moins d'attaque, un peu plus de vie : un combat long, pas un mur.
   */
  bossAtk: 0.5,
  bossHp: 1.25,
  /** Le grand boss seul d'une fin de région (une seule vague) : réglé sur les vraies sections du joueur simulé. */
  soloBossAtk: 0.35,
  soloBossHp: 0.8,
};

export function slotsAt(cleared: number): number {
  return SLOT_UNLOCK_STAGES.filter((s) => cleared >= s).length;
}

export function chapterOf(stage: number): number {
  return Math.ceil(stage / STAGES_PER_CHAPTER);
}

export function stageInChapter(stage: number): number {
  return ((stage - 1) % STAGES_PER_CHAPTER) + 1;
}

export function chapterElement(chapter: number): Element {
  return ELEMENTS[(chapter - 1) % ELEMENTS.length]!;
}

export function isBossStage(stage: number): boolean {
  return stageInChapter(stage) === STAGES_PER_CHAPTER;
}

/**
 * Les 8 régions de la carte (chapitres par région), puis la campagne recommence. Chaque région a son clan de
 * monstres et son décor (src/game/look.ts) ; le dernier niveau de la région est un grand boss, seul.
 */
// (28/11) les premières régions sont courtes (une nouvelle région vient vite au début : la 1re dure la première heure, la
// 2e le premier jour…), les dernières longues : 30 chapitres de 40 niveaux = 1 200 niveaux
export const REGION_CHAPTERS = [2, 3, 3, 4, 4, 5, 5, 4] as const;
const LOOP = REGION_CHAPTERS.reduce((n, c) => n + c, 0);

/** La région d'un chapitre (0 à 7) et sa place dans la région (le premier chapitre vaut 0). */
export function regionOf(chapter: number): { index: number; at: number; last: boolean } {
  let c = (chapter - 1) % LOOP;
  for (let i = 0; i < REGION_CHAPTERS.length; i++) {
    const n = REGION_CHAPTERS[i]!;
    if (c < n) return { index: i, at: c, last: c === n - 1 };
    c -= n;
  }
  return { index: 0, at: 0, last: false };
}

/**
 * L'élément de chaque région de la campagne (28/11 : une région = un clan, ses monstres, son décor et son élément,
 * du premier au dernier chapitre ; avant, l'élément changeait à chaque chapitre et le décor sautait d'un clan à l'autre).
 * Les 4 éléments reviennent deux fois, dans le même ordre : vent, eau, terre, feu (look.ts, CLANS, dans le même ordre).
 */
export const REGION_ELEMENTS: readonly Element[] = ['wind', 'water', 'earth', 'fire', 'wind', 'water', 'earth', 'fire'];

/** L'élément des monstres d'un chapitre de la campagne : celui de sa région. */
export function campaignElement(chapter: number): Element {
  return REGION_ELEMENTS[regionOf(chapter).index]!;
}

/** Le boss d'un élément (titan de terre, léviathan d'eau, dragon de feu, oiseau-tempête de vent). */
export function bossOfElement(element: Element): string {
  return GUILD_BOSSES.find((b) => BOSS_ELEMENT[b] === element) ?? BOSSES[0]!;
}

/** Le dernier niveau d'une région : le grand boss, sans monstres autour. */
export function isRegionFinale(stage: number): boolean {
  return isBossStage(stage) && regionOf(chapterOf(stage)).last;
}

export interface WaveOptions {
  /** Puissance totale de section que ce combat demande. */
  power: number;
  /** Nombre de monstres par vague (comme le nombre de héros du joueur à ce moment-là). */
  count: number;
  waves: number;
  element: Element;
  seed: number;
  boss?: string;
  /** Le boss est seul (grand boss d'une fin de région) : il prend la force des monstres qui l'auraient accompagné. */
  soloBoss?: boolean;
}

const FRONT_SLOTS: Slot[] = [0, 1, 2];
const BACK_SLOTS: Slot[] = [3, 4];

export function buildWaves(o: WaveOptions): UnitInit[][] {
  const rng = createRng(o.seed);
  const perMonster = ((o.power / (100 * o.count)) * BALANCE.monsterScale) / Math.pow(o.waves, BALANCE.waveExponent);
  const waves: UnitInit[][] = [];
  for (let w = 0; w < o.waves; w++) {
    const last = w === o.waves - 1;
    const units: UnitInit[] = [];
    if (last && o.boss) {
      const adds = Math.min(2, o.count - 1);
      const mult = perMonster * Math.max(1, o.count * BALANCE.bossFactor) + (o.soloBoss ? adds * perMonster * 0.4 : 0);
      const boss = monsterToUnit(o.boss, 2, o.element, mult, `e-${w}-boss`);
      const hpK = o.soloBoss ? BALANCE.soloBossHp : BALANCE.bossHp;
      const atkK = o.soloBoss ? BALANCE.soloBossAtk : BALANCE.bossAtk;
      units.push({ ...boss, atk: Math.round(boss.atk * atkK), maxHp: Math.round(boss.maxHp * hpK) });
      if (!o.soloBoss) for (let i = 0; i < adds; i++) units.push(monsterToUnit(pick(rng, FRONT_MONSTERS), i as Slot, o.element, perMonster * 0.6, `e-${w}-${i}`));
    } else {
      const front = Math.min(3, Math.max(1, Math.ceil(o.count * 0.6)));
      for (let i = 0; i < o.count; i++) {
        const isFront = i < front;
        const slot = isFront ? FRONT_SLOTS[i]! : BACK_SLOTS[i - front]!;
        units.push(monsterToUnit(pick(rng, isFront ? FRONT_MONSTERS : BACK_MONSTERS), o.count === 1 ? 2 : slot, o.element, perMonster, `e-${w}-${i}`));
      }
    }
    waves.push(units);
  }
  return waves;
}

/** Les vagues d'un niveau de campagne. */
/** Les monstres d'un niveau de campagne ; `ease` < 1 : l'aide discrète en cas de blocage (data/campaign.ts, STUCK_HELP). */
export function campaignWaves(stage: number, ease = 1): UnitInit[][] {
  const pos = stageInChapter(stage);
  const chapter = chapterOf(stage);
  return buildWaves({
    power: stagePower(stage) * ease,
    count: slotsAt(stage - 1),
    // (28/11) la fin d'une région : le grand boss seul, dès la première vague (avant, deux vagues l'usaient d'abord : un mur)
    waves: isRegionFinale(stage) ? 1 : pos <= 10 ? 1 : pos <= 30 ? 2 : 3,
    element: campaignElement(chapter),
    seed: stage * 7919,
    boss: isBossStage(stage) ? bossOfElement(campaignElement(chapter)) : undefined,
    soloBoss: isRegionFinale(stage),
  });
}
