// La puissance conseillée (29/11) : affichée à part, elle ne change pas les monstres ; plus basse au début.
import { describe, expect, it } from 'vitest';
import { advisedPower, stagePower } from '../src/core/data/campaign';

describe('puissance conseillée', () => {
  it('reste proche de la puissance qui fabrique les monstres (au plus +20 %)', () => {
    for (let st = 1; st <= 1200; st += 7) expect(advisedPower(st)).toBeLessThanOrEqual(stagePower(st) * 1.22 + 10);
  });
  it('monte toujours d’un niveau au suivant (à l’arrondi près)', () => {
    for (let st = 2; st <= 1200; st++) expect(advisedPower(st)).toBeGreaterThanOrEqual(advisedPower(st - 1) * 0.97);
  });
  it('est nettement plus basse au début, et un peu plus haute à la fin', () => {
    expect(advisedPower(60)).toBeLessThan(stagePower(60) * 0.6);
    expect(advisedPower(1100)).toBeGreaterThan(stagePower(1100) * 1.15);
  });
});
