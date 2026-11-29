// La durée des combats à l'écran (29/11) : rapide au début, un peu plus long ensuite, environ 20 s au plus.
import { describe, expect, it } from 'vitest';
import { displayTempo, screenSeconds } from '../src/game/fight-tempo';

describe('durée des combats à l\'écran', () => {
  it('un combat court est montré tel quel', () => {
    expect(displayTempo(3)).toBe(1);
    expect(screenSeconds(8)).toBe(8);
  });
  it('la durée à l\'écran grandit toujours avec la durée du combat', () => {
    let last = 0;
    for (let s = 1; s <= 90; s++) {
      expect(screenSeconds(s)).toBeGreaterThan(last);
      last = screenSeconds(s);
    }
  });
  it('les combats de fin de campagne (30 à 35 s de règles) restent sous 20 s', () => {
    expect(screenSeconds(35)).toBeLessThan(20.5);
    expect(screenSeconds(20)).toBeLessThan(14);
  });
});
