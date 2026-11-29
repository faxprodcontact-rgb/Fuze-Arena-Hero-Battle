// GÉNÉRÉ par outils-audio/fabrique_sons.py (ne pas modifier à la main) : la planche des effets sonores
// (public/art/audio/sons.mp3) et l'endroit de chaque son, en secondes : [début, durée].
export const SONS_URL = 'art/audio/sons.mp3';

export const SONS = {
  'tap': [0.1, 0.041],
  'tab': [0.391, 0.095],
  'reward': [0.736, 0.528],
  'error': [1.514, 0.162],
  'coins': [1.926, 0.703],
  'chest': [2.879, 0.412],
  'levelup': [3.541, 1.051],
  'fusion': [4.842, 1.59],
  'summon-charge': [6.682, 1.821],
  'reveal': [8.753, 0.287],
  'reveal-epic': [9.29, 1.11],
  'reveal-legend': [10.65, 1.979],
  'swing': [12.879, 0.399],
  'hit': [13.528, 0.24],
  'crit': [14.018, 0.428],
  'shoot': [14.696, 0.303],
  'miss': [15.25, 0.247],
  'heal': [15.747, 0.879],
  'shield': [16.876, 0.979],
  'ko': [18.105, 0.32],
  'victory': [18.675, 1.554],
  'defeat': [20.479, 1.443],
  'spell-water': [22.172, 0.746],
  'spell-fire': [23.168, 1.207],
  'spell-wind': [24.625, 1.466],
  'spell-earth': [26.341, 1.164],
  'cast': [27.755, 1.437],
} as const satisfies Record<string, readonly [number, number]>;

export type Son = keyof typeof SONS;

/** Les musiques de fond (public/art/audio/musique-<nom>.mp3). */
export const MUSIQUES = ['accueil', 'menus', 'combat', 'evenement'] as const;
export type Musique = (typeof MUSIQUES)[number];
