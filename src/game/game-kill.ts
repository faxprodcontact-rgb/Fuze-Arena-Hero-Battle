// Arrêter un jeu Phaser en rendant vraiment sa mémoire graphique au téléphone (bug du 26/11 : le jeu plantait en
// changeant d'écran). Sur iPhone, un contexte WebGL abandonné n'est pas libéré tout de suite : après quelques combats ou
// retours à l'accueil, la page dépasse sa mémoire et Safari la recharge. On le perd donc exprès, juste après la fin.
import type Phaser from 'phaser';

/** Les jeux déjà arrêtés (29/11 : un combat est arrêté deux fois, à sa fin puis quand l'écran se ferme ; réveiller un
 * jeu déjà détruit fait planter Phaser). */
const killed = new WeakSet<object>();

export function killGame(game: Phaser.Game): void {
  if (killed.has(game)) return;
  killed.add(game);
  const gl = (game.renderer as { gl?: WebGLRenderingContext } | null)?.gl;
  const canvas = game.canvas as HTMLCanvasElement | undefined;
  // (29/11, le propriétaire : « après un combat, l'accueil est vide ») Phaser ne finit son arrêt qu'à sa prochaine image :
  // un jeu endormi (le combat de l'accueil quand on ouvre la préparation) ne s'arrêtait jamais, sa toile vide restait
  // en place et cachait le nouveau combat de l'accueil. On le réveille pour qu'il s'arrête, et on retire sa toile tout de suite.
  game.loop?.wake?.();
  game.destroy(true);
  canvas?.remove();
  if (gl) setTimeout(() => gl.getExtension('WEBGL_lose_context')?.loseContext(), 300);
}

/**
 * Le combat de l'accueil dort quand on quitte l'accueil (idle-scene.ts) ; mais un autre combat qui démarre (campagne,
 * Colisée, aperçu d'une compétence) charge ses propres dessins : on libère alors vraiment celui de l'accueil, pour ne
 * jamais garder deux jeux en mémoire en même temps (plantage « Un problème récurrent est survenu » sur iPhone, 26/11).
 */
let idleRelease: (() => void) | undefined;
export function onIdleRelease(fn: (() => void) | undefined): void {
  idleRelease = fn;
}
export function releaseIdle(): void {
  idleRelease?.();
}
