// Le jeu unique (moteur de combat unique, 29/11/2026, demande du propriétaire) : UN seul jeu Phaser pour toute l'appli
// (combat de l'accueil, combats, Colisée, aperçu des sorts), au lieu d'en créer puis d'en détruire un à chaque combat.
// Sur iPhone, chaque jeu détruit laissait un contexte WebGL que Safari libère mal (plantages « Un problème récurrent est
// survenu ») ; et chaque combat redécodait toutes ses planches. Maintenant :
// - `show` déplace la toile du jeu dans le cadre de l'écran, règle sa taille, met une scène neuve et réveille le jeu ;
//   la fonction rendue arrête la scène et endort le jeu (rien ne tourne entre deux écrans) ;
// - l'arrêt tardif d'un ancien écran ne touche jamais le nouveau (tours de parole, turns.ts) ;
// - les dessins restent en mémoire d'un écran à l'autre, sous un plafond (texture-budget.ts, appliqué quand la scène est
//   prête : elle ne perd jamais les siens).
import Phaser from 'phaser';
import { W } from './fight-view';
import { noteTextures } from './texture-budget';
import { Turns } from './turns';

export type SceneKey = 'idle' | 'battle' | 'coliseum' | 'skill';

/** Le cadre d'un écran : la toile s'y place, à la hauteur de jeu voulue (largeur toujours W). */
export interface Frame {
  parent: HTMLElement;
  height: number;
  /** fit : tout le jeu se voit (combats) ; envelop : le jeu remplit le cadre, quitte à déborder (accueil). */
  mode: 'fit' | 'envelop';
  center: 'h' | 'both';
}

let game: Phaser.Game | undefined;
const turns = new Turns();

const scaleMode = (f: Frame) => (f.mode === 'fit' ? Phaser.Scale.FIT : Phaser.Scale.ENVELOP);
const centerMode = (f: Frame) => (f.center === 'h' ? Phaser.Scale.CENTER_HORIZONTALLY : Phaser.Scale.CENTER_BOTH);

function create(f: Frame): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent: f.parent,
    width: W,
    height: f.height,
    // transparent : l'accueil et l'aperçu laissent voir le fond du menu ; les combats posent leur propre fond
    transparent: true,
    banner: false,
    scale: { mode: scaleMode(f), autoCenter: centerMode(f) },
    scene: [],
  });
}

/** La toile va dans le cadre, à sa taille et à sa façon de le remplir. */
function place(g: Phaser.Game, f: Frame): void {
  if (g.canvas.parentElement !== f.parent) f.parent.appendChild(g.canvas);
  const s = g.scale;
  s.parent = f.parent;
  s.scaleMode = scaleMode(f);
  s.displaySize.setAspectMode(s.scaleMode);
  s.autoCenter = centerMode(f);
  s.getParentBounds();
  if (s.gameSize.width !== W || s.gameSize.height !== f.height) s.setGameSize(W, f.height);
  else s.refresh();
}

/** Phaser n'accepte d'ajouter ou de retirer une scène qu'en dehors de son image en cours, et une fois prêt. */
function whenFree(g: Phaser.Game, fn: () => void): void {
  if (!g.isRunning) g.events.once(Phaser.Core.Events.READY, () => setTimeout(fn, 0));
  else if (g.scene.isProcessing) setTimeout(fn, 0);
  else fn();
}

/** Arrête et retire toutes les scènes (leurs objets sont libérés ; les dessins restent dans le jeu). */
function clear(g: Phaser.Game): void {
  for (const sc of [...g.scene.getScenes(false)]) {
    const key = sc.sys.settings.key;
    g.scene.stop(key);
    g.scene.remove(key);
  }
}

/** Affiche une scène dans le cadre. Renvoie la fonction qui l'arrête (sans effet si un autre écran a pris la main). */
export function show(frame: Frame, key: SceneKey, scene: new (...args: never[]) => Phaser.Scene, data: object): () => void {
  const id = turns.begin();
  if (game) place(game, frame);
  else game = create(frame);
  // pour les contrôles en local seulement (simulations/mesure-combat.mjs) ; absent du jeu publié
  if (import.meta.env.DEV) (globalThis as { __game?: unknown }).__game = game;
  const g = game;
  whenFree(g, () => {
    if (!turns.isCurrent(id)) return;
    clear(g);
    // une scène neuve à chaque fois : rien ne reste du combat d'avant (hors d'une image, retirer puis remettre la même
    // clé est immédiat ; la clé est celle que la scène se donne, voir son constructeur)
    const sc = g.scene.add(key, scene, true, data);
    sc?.events.once(Phaser.Scenes.Events.CREATE, () => noteTextures(sc));
    g.loop.wake();
  });
  return () => {
    if (!turns.isCurrent(id)) return;
    turns.end(id);
    whenFree(g, () => {
      if (!turns.none()) return; // un autre écran a pris la main entre-temps
      clear(g);
      g.loop.sleep();
    });
  };
}
