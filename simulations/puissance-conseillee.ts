// La puissance conseillée (29/11/2026) : des joueurs automatiques jouent le vrai jeu ; à chaque combat de campagne on
// note la puissance de la section rapportée à la puissance des monstres (`stagePower`) et le résultat. Le tableau donne,
// par tranche de niveaux, la part des victoires selon ce rapport : la puissance conseillée (`ADVICE_ANCHORS` de
// src/core/data/campaign.ts) se règle là où l'on gagne environ 3 fois sur 4.
//   npx tsx simulations/puissance-conseillee.ts [joueurs] [jours]     (environ 3 minutes par joueur pour 200 jours)
import { Battle } from '../src/core/battle/engine';
import { advisedPower, stagePower } from '../src/core/data/campaign';
import { teamPower } from '../src/game/state/selectors';
import { getState } from '../src/game/state/store';
import { RealPlayer } from './vrai-jeu';

const log: { stage: number; ratio: number; advised: number; win: boolean }[] = [];
const proto = Battle.prototype as unknown as { finish: (win: boolean, ev: unknown) => void };
const orig = proto.finish;
proto.finish = function (this: Battle, win: boolean, ev: unknown) {
  if (new Error().stack!.includes('campaign')) {
    const s = getState();
    const stage = s.campaign.cleared + 1;
    const p = teamPower(s);
    log.push({ stage, ratio: p / stagePower(stage), advised: p / advisedPower(stage), win });
  }
  return orig.call(this, win, ev);
};

const players = Number(process.argv[2] ?? 3);
const days = Number(process.argv[3] ?? 200);
for (let seed = 1; seed <= players; seed++) new RealPlayer('regulier', seed).run(days);

const TRANCHES = [[1, 40], [41, 100], [101, 200], [201, 300], [301, 400], [401, 500], [501, 600], [601, 800], [801, 1000], [1001, 1200]];
const BINS = [0, 0.5, 0.7, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 99];
const cell = (rows: typeof log) => (rows.length ? `${Math.round((100 * rows.filter((r) => r.win).length) / rows.length)}%/${rows.length}` : '-').padStart(9);
for (const key of ['ratio', 'advised'] as const) {
  console.log(`\nPart des victoires selon (puissance de la section) / ${key === 'ratio' ? 'puissance des monstres' : 'puissance CONSEILLÉE'} :`);
  console.log('niveaux   ' + BINS.slice(0, -1).map((b, i) => `${b}-${BINS[i + 1] === 99 ? '…' : BINS[i + 1]}`.padStart(9)).join(''));
  for (const [lo, hi] of TRANCHES) {
    const rows = log.filter((r) => r.stage >= lo! && r.stage <= hi!);
    console.log(`${`${lo}-${hi}`.padEnd(10)}` + BINS.slice(0, -1).map((b, i) => cell(rows.filter((r) => r[key] >= b && r[key] < BINS[i + 1]!))).join(''));
  }
}
