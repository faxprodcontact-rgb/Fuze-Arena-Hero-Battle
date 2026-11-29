// Fin d'un combat (game-kill.ts) : le combat est arrêté deux fois (à la fin, et quand l'écran se ferme). Depuis la
// v0.80.2, le jeu est réveillé avant d'être arrêté : un second réveil d'un jeu déjà détruit plante Phaser (29/11).
import { describe, expect, it } from 'vitest';
import { killGame } from '../src/game/game-kill';

function fakeGame() {
  const calls = { wake: 0, destroy: 0 };
  const game = { loop: { wake: () => void calls.wake++ }, destroy: () => void calls.destroy++, canvas: undefined, renderer: null };
  return { game: game as never, calls };
}

describe('arrêt d’un combat', () => {
  it('un jeu déjà arrêté n’est ni réveillé ni détruit une seconde fois', () => {
    const { game, calls } = fakeGame();
    killGame(game);
    killGame(game);
    expect(calls.wake).toBe(1);
    expect(calls.destroy).toBe(1);
  });
});
