// Puissance demandée pour chaque niveau de campagne.
// Points d'ancrage réglés le 28/11 sur le VRAI jeu par `npx tsx simulations/calibrer-vrai.ts` (voir docs/simulations.md),
// recalés le 29/11 avec la liste de vœux, l'aide discrète en cas de blocage et les coups plus forts (HP_SCALE) : passe 4
// de 6, fin de la campagne vers le jour 171, plus long mur 3 jours,
// entre deux points la puissance monte de façon régulière (interpolation logarithmique).

export interface Anchor {
  stage: number;
  power: number;
}

export const CAMPAIGN_ANCHORS: Anchor[] = [
  { stage: 1, power: 30 },
  { stage: 15, power: 600 },
  { stage: 150, power: 6102 },
  { stage: 260, power: 11887 },
  { stage: 380, power: 21318 },
  { stage: 500, power: 30845 },
  { stage: 680, power: 52576 },
  { stage: 860, power: 79155 },
  { stage: 980, power: 120520 },
  { stage: 1070, power: 161696 },
  { stage: 1140, power: 206516 },
  { stage: 1200, power: 237040 },
];

export function curveFromAnchors(anchors: readonly Anchor[]): (stage: number) => number {
  return (stage: number) => {
    const first = anchors[0]!;
    if (stage <= first.stage) return first.power;
    for (let i = 1; i < anchors.length; i++) {
      const a = anchors[i - 1]!;
      const b = anchors[i]!;
      if (stage <= b.stage || i === anchors.length - 1) {
        const k = (stage - a.stage) / (b.stage - a.stage);
        return a.power * (b.power / a.power) ** k;
      }
    }
    return first.power;
  };
}

export const stagePower = curveFromAnchors(CAMPAIGN_ANCHORS);

// ---------- Aide discrète en cas de blocage ----------
// (29/11/2026, demande du propriétaire : moins de chance dans la durée de la campagne, « discrètement, sans le dire au
// joueur ») : après une défaite sur un niveau, s'il y reste bloqué plus de `graceDays` jours, les monstres de CE niveau
// perdent `perDay` de leur force par jour de plus, jusqu'à `max`. Rien ne l'affiche (la puissance conseillée ne change pas).
export const STUCK_HELP = { graceDays: 1, perDay: 0.04, max: 0.2 };

/** La part de force gardée par les monstres d'un niveau où l'on est bloqué depuis `days` jours (1 = aucune aide). */
export function stuckEase(days: number, losses: number): number {
  if (losses < 1) return 1;
  return 1 - Math.min(STUCK_HELP.max, STUCK_HELP.perDay * Math.max(0, days - STUCK_HELP.graceDays));
}

// ---------- Puissance conseillée (affichée) ----------
// La puissance de `stagePower` sert à FABRIQUER les monstres : y toucher changerait la difficulté. La puissance
// CONSEILLÉE, affichée au joueur (campagne, tour, donjons, Événement), est mesurée à part sur le vrai jeu
// (29/11/2026, demande du propriétaire : « on gagne souvent avec 70 % de la puissance affichée ») : une section qui l'a
// gagne environ 3 fois sur 4 (jusqu'au niveau 500 ; ensuite une fois sur deux, voir ci-dessous). Facteur appliqué à `stagePower`, entre deux points il varie en ligne droite.
// Mesure : `npx tsx simulations/puissance-conseillee.ts` (joueurs automatiques, voir docs/simulations.md).
// Mesures (7 joueurs automatiques sur 200 jours, 13 000 combats de campagne ; part des victoires selon la puissance de
// la section rapportée à `stagePower`) : niveaux 1-100, on gagne même avec moins de la moitié ; 100-300 : 85 à 98 % de
// victoires dès 0,8 ; 300-500 : 75 à 85 % vers 0,8-0,9 ; au-delà de 600, environ une victoire sur deux à 1 (la
// composition et les éléments comptent beaucoup) et 3 sur 4 vers 1,2 en fin de campagne (mesure refaite après les coups
// plus forts : le conseil monte à 1,15-1,2 à partir du niveau 800).
export const ADVICE_ANCHORS: { stage: number; factor: number }[] = [
  { stage: 1, factor: 0.6 },
  { stage: 60, factor: 0.5 },
  { stage: 150, factor: 0.7 },
  { stage: 300, factor: 0.8 },
  { stage: 450, factor: 0.9 },
  { stage: 600, factor: 1 },
  { stage: 800, factor: 1.15 },
  { stage: 1000, factor: 1.2 },
  { stage: 1200, factor: 1.2 },
];

export function adviceFactor(stage: number): number {
  const a = ADVICE_ANCHORS;
  if (stage <= a[0]!.stage) return a[0]!.factor;
  for (let i = 1; i < a.length; i++) {
    if (stage <= a[i]!.stage) {
      const k = (stage - a[i - 1]!.stage) / (a[i]!.stage - a[i - 1]!.stage);
      return a[i - 1]!.factor + (a[i]!.factor - a[i - 1]!.factor) * k;
    }
  }
  return a[a.length - 1]!.factor;
}

/** La puissance conseillée pour un niveau (affichée ; arrondie pour se lire facilement). */
export function advisedPower(stage: number): number {
  const p = stagePower(stage) * adviceFactor(stage);
  const step = p < 1000 ? 10 : p < 10000 ? 50 : 500;
  return Math.max(step, Math.round(p / step) * step);
}
