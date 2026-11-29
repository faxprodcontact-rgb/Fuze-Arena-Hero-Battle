// Le « joueur fou » (contrôle complet du 29/11/2026) : il appuie au hasard sur toutes les actions du jeu, des milliers de
// fois, avec des arguments parfois absurdes (héros d'un autre, objet déjà porté, monnaie qui manque…), fait passer le temps
// et joue les combats de tous les modes. Après CHAQUE action, il vérifie que la sauvegarde reste saine :
// monnaies finies et jamais négatives, héros et objets cohérents, sections sans héros fantômes, etc.
//   npx tsx simulations/joueur-fou.ts [parties] [actions par partie]
import { Battle } from '../src/core/battle/engine';
import { HEROES, heroDef } from '../src/core/data/heroes';
import { GEAR_SLOTS } from '../src/core/data/items';
import { RARITY_RULES } from '../src/core/data/stars';
import { levelCap } from '../src/core/data/stats';
import type { DungeonKind } from '../src/core/data/modes';
import { createRng } from '../src/core/rng';
import * as A from '../src/game/state/actions';
import { fresh, getState, replaceState, update } from '../src/game/state/store';
import type { BattlePlan, BattleRequest, BattleResult } from '../src/game/state/actions';

function fight(req: BattleRequest): BattleResult {
  const b = new Battle({ heroes: req.heroes, waves: req.waves, seed: req.seed, auto: true });
  let guard = 0;
  while (!b.over) {
    b.step();
    if (++guard > 5000) throw new Error('combat sans fin (plus de 5000 pas)');
  }
  return {
    win: b.win,
    damage: b.enemies.reduce((sum, e) => sum + (e.maxHp - e.hp), 0),
    alive: b.heroes.filter((h) => h.hp > 0).length / Math.max(1, b.heroes.length),
    heroHp: Object.fromEntries(b.heroes.map((h) => [h.id, h.hp > 0 ? h.hp / h.maxHp : 0])),
    inputs: [],
  };
}

/** Ce qui cloche dans la sauvegarde (vide = tout va bien). */
export function problems(): string[] {
  const s = getState();
  const out: string[] = [];
  const num = (label: string, v: unknown, int = true) => {
    if (typeof v !== 'number' || !Number.isFinite(v)) out.push(`${label} n'est pas un nombre (${String(v)})`);
    else if (v < 0) out.push(`${label} négatif (${v})`);
    else if (int && !Number.isInteger(v)) out.push(`${label} pas entier (${v})`);
  };
  for (const [k, v] of Object.entries(s.wallet)) num(`monnaie ${k}`, v);
  for (const [k, v] of Object.entries(s.fragments)) num(`fragments ${k}`, v);
  num('compte niveau', s.account.level);
  num('compte xp', s.account.xp);
  num('campagne', s.campaign.cleared);
  num('tour', s.tower.floor);
  const uids = new Set<number>();
  for (const h of s.heroes) {
    if (uids.has(h.uid)) out.push(`héros en double uid ${h.uid}`);
    uids.add(h.uid);
    if (h.uid >= s.nextUid) out.push(`uid ${h.uid} ≥ nextUid ${s.nextUid}`);
    try { heroDef(h.defId); } catch { out.push(`héros inconnu ${h.defId}`); }
    num(`étoiles ${h.uid}`, h.stars);
    num(`niveau ${h.uid}`, h.level);
    if (h.level < 1) out.push(`niveau < 1 pour ${h.uid}`);
    try {
      const rule = RARITY_RULES[heroDef(h.defId).rarity];
      if (h.stars > rule.maxStars || h.stars < rule.bornStars) out.push(`étoiles hors limites ${h.defId} ${h.stars}★`);
      if (h.level > levelCap(h.stars)) out.push(`niveau ${h.level} au-delà du plafond ${levelCap(h.stars)} (${h.stars}★)`);
    } catch { /* héros inconnu : déjà signalé */ }
    if (h.xp !== undefined) num(`xp ${h.uid}`, h.xp, false);
  }
  const team = (label: string, f: [number, number][] | undefined) => {
    if (!f) return;
    const slots = new Set<number>(), seen = new Set<number>();
    if (f.length > 5) out.push(`${label} : plus de 5 héros`);
    for (const [uid, slot] of f) {
      if (!uids.has(uid)) out.push(`${label} : héros fantôme ${uid}`);
      if (seen.has(uid)) out.push(`${label} : héros ${uid} deux fois`);
      if (slots.has(slot)) out.push(`${label} : case ${slot} deux fois`);
      if (slot < 0 || slot > 8) out.push(`${label} : case ${slot} hors du terrain`);
      seen.add(uid); slots.add(slot);
    }
  };
  team('section', s.formation as never);
  team('défense', s.defenseTeam as never);
  if (s.heroes.length && !s.formation.length) out.push('section vide alors que des héros existent');
  const items = new Set<number>();
  const worn = new Map<string, number>();
  for (const it of s.items) {
    if (items.has(it.uid)) out.push(`objet en double ${it.uid}`);
    items.add(it.uid);
    if (it.uid >= s.nextUid) out.push(`objet ${it.uid} ≥ nextUid`);
    if (it.heroUid !== undefined) {
      if (!uids.has(it.heroUid)) out.push(`objet ${it.uid} porté par un héros disparu ${it.heroUid}`);
      const key = `${it.heroUid}/${it.slot}`;
      if (worn.has(key)) out.push(`héros ${it.heroUid} porte deux objets ${it.slot}`);
      worn.set(key, it.uid);
    }
  }
  for (const uid of Object.keys(s.slotLevels)) if (!uids.has(Number(uid))) out.push(`renforcement d'un héros disparu ${uid}`);
  for (const m of s.daily.missions) for (const u of m.heroUids) if (!uids.has(u) && !m.claimed) out.push(`mission ${m.id} : héros disparu ${u}`);
  for (const u of s.coliseum?.team ?? []) if (!uids.has(u)) out.push(`Colisée : héros disparu ${u}`);
  for (const [u] of s.event?.run?.team ?? []) if (!uids.has(u)) out.push(`Événement : héros disparu ${u}`);
  for (const id of s.discovered) if (!HEROES.some((h) => h.id === id)) out.push(`découvert inconnu ${id}`);
  for (const h of s.heroes) if (!s.discovered.includes(h.defId) && !h.defId.startsWith('joker')) out.push(`héros ${h.defId} pas dans « découverts »`);
  try {
    const back = JSON.parse(JSON.stringify(s));
    if (JSON.stringify(back) !== JSON.stringify(s)) out.push('sauvegarde qui change à la relecture');
  } catch (e) { out.push(`sauvegarde illisible : ${String(e)}`); }
  if (JSON.stringify(s).includes('null') && /":null/.test(JSON.stringify(s.wallet))) out.push('monnaie à null');
  return out;
}

function play(plan: BattlePlan | null | undefined) {
  if (!plan) return;
  const req = plan.build?.();
  if (!req) return;
  A.finishBattle(req, fight(req));
}

const RICH = process.env.PAUVRE ? 0 : 1;

export function crazy(seed: number, steps: number): { errors: Map<string, string>; done: number } {
  const rng = createRng(seed * 7 + 3) as () => number;
  const pick = <T,>(a: readonly T[]): T | undefined => (a.length ? a[Math.floor(rng() * a.length)] : undefined);
  const int = (n: number) => Math.floor(rng() * n);
  const s0 = fresh(Date.UTC(2026, 0, 5, 7) + seed * 7919);
  s0.named = true; s0.name = 'Fou'; s0.tutorial = -1; s0.rng = seed * 101 + 1;
  replaceState(s0);
  A.ensureDay();
  A.summon('normal', 1);
  A.tutorialGift();
  const errors = new Map<string, string>();
  const heroUid = () => (rng() < 0.05 ? 99999 : pick(getState().heroes)?.uid ?? 1);
  const itemUid = () => (rng() < 0.05 ? 99999 : pick(getState().items)?.uid ?? 1);
  const kinds: DungeonKind[] = ['gold', 'essence', 'gear'];
  const actions: [string, number, () => unknown][] = [
    ['temps', 6, () => { update((s) => void (s.timeShift += (1 + int(30)) * 3.6e6)); A.ensureDay(); }],
    ['riche', RICH, () => update((s) => { for (const k of Object.keys(s.wallet)) { const w = s.wallet as never as Record<string, number>; w[k] = (w[k] ?? 0) + 500 + int(5000); } })],
    ['campagne', 8, () => { const r = A.campaignBattle(); A.finishBattle(r, fight(r)); }],
    ['tour', 3, () => play(A.towerPlan())],
    ['donjon', 3, () => play(A.dungeonPlan(pick(kinds)!))],
    ['balayage', 2, () => A.sweepDungeon(pick(kinds)!)],
    ['boss guilde', 2, () => play(A.guildBossPlan())],
    ['arène', 2, () => play(A.arenaPlan(pick(getState().arena.opponents)?.id ?? 'x'))],
    ['événement', 3, () => { if (A.eventTriesLeft(getState()) > 0) play(A.eventPlan()); }],
    ['bonus événement', 1, () => A.eventChooseBonus(pick(['atk', 'def', 'heal', 'revive', 'crit'] as never[])!)],
    ['abandon événement', 1, () => A.eventAbandon()],
    ['colisée', 2, () => { A.ensureColiseum(); if (A.findColiseumFoe()) A.finishColiseum(); }],
    ['équipe colisée', 1, () => A.setColiseumTeam([heroUid(), heroUid(), heroUid()])],
    ['achat colisée', 1, () => A.buyColiseumFight()],
    ['semaine colisée', 1, () => A.claimColiseumWeek()],
    ['guerre', 1, () => { A.ensureWar(); play(A.warPlan(int(5))); A.claimWar(); }],
    ['ami combat', 1, () => play(A.friendPlan(pick(getState().friends.list)?.id ?? 'x'))],
    ['ami ajout', 1, () => A.addFriend(pick(A.friendSuggestions())?.id ?? 'ZZZ')],
    ['ami cadeau', 1, () => { A.sendGift(); A.claimGifts(); }],
    ['ami retrait', 1, () => A.removeFriend(pick(getState().friends.list)?.id ?? 'x')],
    ['butin', 3, () => A.collectIdle()],
    ['butin rapide', 1, () => A.fastLoot()],
    ['invocation', 3, () => A.summon(pick(['normal', 'heroic', 'special', 'faction'] as never[]) ?? 'normal', rng() < 0.5 ? 1 : 10)],
    ['fragments', 1, () => { A.setFragmentTarget(pick(HEROES)!.id); A.claimFragments(pick(HEROES)!.id); }],
    ['niveau', 5, () => A.levelUp(heroUid(), 1 + int(10))],
    ['fusion', 3, () => A.fuse(heroUid())],
    ['tout fusionner', 1, () => A.fuseAllSimple()],
    ['renaissance', 1, () => A.resetHero(heroUid())],
    ['section auto', 2, () => A.autoFormation()],
    ['section retire/ajoute', 3, () => A.toggleInFormation(heroUid())],
    ['section case', 2, () => A.placeInSlot(heroUid(), int(9) as never)],
    ['section échange', 1, () => A.swapSlots(int(9) as never, int(9) as never)],
    ['défense', 1, () => { A.toggleInFormation(heroUid(), 'defense'); A.autoFormation([], 'defense'); }],
    ['équiper', 2, () => A.equipBest(heroUid())],
    ['équiper objet', 2, () => A.equipItem(itemUid(), heroUid())],
    ['déséquiper', 1, () => (rng() < 0.5 ? A.unequipAll(heroUid()) : A.unequipItem(itemUid()))],
    ['renforcer', 2, () => A.upgradeSlot(heroUid(), pick(GEAR_SLOTS)!)],
    ['forge', 1, () => (rng() < 0.5 ? A.forgeItem(itemUid()) : A.forgeAll())],
    ['recyclage', 1, () => A.recycleItems([itemUid(), itemUid()])],
    ['missions', 2, () => { const m = pick(getState().daily.missions); if (m) { A.sendMission(m.id); A.claimMission(m.id); } }],
    ['quêtes', 2, () => { for (const k of ['daily', 'weekly'] as const) { A.claimQuest(`q${int(8)}`, k); A.claimChest(int(5), k); } }],
    ['passe', 1, () => A.claimPass(int(40), rng() < 0.5)],
    ['pub', 1, () => A.watchAd(pick(['gems', 'gold', 'summon', 'fastLoot', 'scrolls'] as never[])!)],
    ['boutique', 2, () => A.buyOffer(pick(['starter', 'growth', 'card', 'noAds', 'pass', 'gems-1', 'gems-2'])!)],
    ['parchemin rouge', 1, () => A.buyRedScroll()],
    ['échange', 2, () => A.buyExchange(pick(['arena', 'guild', 'coliseum'] as const)!, `x${int(10)}`)],
    ['connexion', 2, () => A.claimLogin(pick(A.loginLegendChoices()))],
    ['courrier', 1, () => { A.checkMail(); A.claimMail(); }],
    ['joker', 1, () => { if (A.jokerPending()) A.claimJoker(pick(['fire', 'water', 'earth', 'wind'] as never[])!); }],
    ['guilde', 1, () => (rng() < 0.7 ? A.joinGuild('Les Fous') : A.leaveGuild())],
    ['nom', 1, () => A.rename(rng() < 0.5 ? 'Ab' : `Fou${int(999)}`)],
    ['avatar', 1, () => A.setAvatar(pick(HEROES)!.id)],
  ];
  const total = actions.reduce((n, a) => n + a[1], 0);
  let done = 0;
  let before = new Set<string>();
  for (let i = 0; i < steps; i++) {
    let r = rng() * total;
    const act = actions.find((a) => (r -= a[1]) < 0)!;
    try {
      act[2]();
    } catch (e) {
      const key = `plantage « ${act[0]} » : ${String((e as Error).message ?? e).slice(0, 160)}`;
      if (!errors.has(key)) errors.set(key, String((e as Error).stack ?? '').split('\n').slice(1, 4).join(' | '));
    }
    const now = new Set(problems());
    for (const p of now) {
      if (before.has(p)) continue;
      const key = `après « ${act[0]} » : ${p.replace(/\d+/g, 'N')}`;
      if (!errors.has(key)) errors.set(key, p);
    }
    before = now;
    done++;
  }
  return { errors, done };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const runs = Number(process.argv[2] ?? 5);
  const steps = Number(process.argv[3] ?? 3000);
  const all = new Map<string, string>();
  for (let seed = 1; seed <= runs; seed++) {
    const { errors } = crazy(seed, steps);
    const s = getState();
    console.log(`partie ${seed} : campagne ${s.campaign.cleared}, ${s.heroes.length} héros, ${s.items.length} objets, ${errors.size} problèmes`);
    for (const [k, v] of errors) all.set(k, v);
  }
  console.log(`\n${all.size} problèmes différents :`);
  for (const [k, v] of all) console.log(`- ${k}\n    ${v}`);
}
