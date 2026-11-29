// GÉNÉRÉ par outils-audio/fabrique_sons.py (ne pas modifier à la main) : la planche des effets sonores
// (public/art/audio/sons.mp3) et l'endroit de chaque son, en secondes : [début, durée].
export const SONS_URL = 'art/audio/sons.mp3';

export const SONS = {
  'tap': [0.1, 0.041],
  'tab': [0.391, 0.095],
  'reward': [0.736, 0.688],
  'error': [1.674, 0.162],
  'coins': [2.086, 0.703],
  'chest': [3.039, 0.412],
  'levelup': [3.701, 1.086],
  'fusion': [5.037, 1.59],
  'summon-charge': [6.876, 1.997],
  'reveal': [9.123, 0.863],
  'reveal-epic': [10.236, 1.47],
  'reveal-legend': [11.956, 2.539],
  'swing-1': [14.745, 0.399],
  'swing-2': [15.395, 0.433],
  'swing-3': [16.078, 0.307],
  'hit-1': [16.635, 0.198],
  'hit-2': [17.083, 0.2],
  'hit-3': [17.533, 0.204],
  'hit-4': [17.987, 0.207],
  'hit-5': [18.444, 0.274],
  'shoot-1': [18.969, 0.269],
  'shoot-2': [19.487, 0.286],
  'shoot-3': [20.023, 0.248],
  'cast-1': [20.522, 0.425],
  'cast-2': [21.197, 0.442],
  'cast-3': [21.889, 0.424],
  'crit': [22.563, 0.378],
  'miss': [23.192, 0.247],
  'heal': [23.689, 0.583],
  'shield': [24.522, 0.682],
  'ko': [25.454, 0.32],
  'victory': [26.023, 1.438],
  'defeat': [27.712, 1.594],
  'spell-water': [29.555, 0.746],
  'spell-fire': [30.551, 1.204],
  'spell-wind': [32.006, 1.431],
  'spell-earth': [33.686, 1.171],
  'spell-magic': [35.108, 0.875],
} as const satisfies Record<string, readonly [number, number]>;

export type Son = keyof typeof SONS;

/** Les sons qui ont plusieurs versions (`hit` = hit-1, hit-2…) : audio.ts en tire une au hasard. */
export const GROUPES = {
  'swing': ['swing-1', 'swing-2', 'swing-3'],
  'hit': ['hit-1', 'hit-2', 'hit-3', 'hit-4', 'hit-5'],
  'shoot': ['shoot-1', 'shoot-2', 'shoot-3'],
  'cast': ['cast-1', 'cast-2', 'cast-3'],
} as const satisfies Record<string, readonly Son[]>;

export type Groupe = keyof typeof GROUPES;

/** Les musiques de fond (public/art/audio/musique-<nom>.mp3). */
export const MUSIQUES = ['accueil', 'menus', 'combat', 'evenement'] as const;
export type Musique = (typeof MUSIQUES)[number];
