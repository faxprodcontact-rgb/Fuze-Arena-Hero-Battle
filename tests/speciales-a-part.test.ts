// Les spéciales sur leur propre planche (29/11/2026) : chaque personnage a ses cases de spéciale, la planche
// <id>-s.webp se retire de la mémoire comme les autres dessins du combat.
import { describe, expect, it } from 'vitest';
import { VECTO_ANIM } from '../src/game/vecto-anim';
import { isEvictable } from '../src/game/texture-budget';

type Rect = readonly number[];
interface C { frames: readonly Rect[]; spe?: { size: readonly number[]; frames: readonly Rect[] }; anims: Record<string, { f: readonly number[]; cible?: readonly number[]; proj?: readonly number[]; retour?: readonly number[]; rayon?: readonly number[] }> }

describe('spéciales sur leur planche', () => {
  const chars = VECTO_ANIM.chars as unknown as Record<string, C>;
  it('chaque personnage a la planche de sa spéciale, et ses numéros visent ses cases', () => {
    for (const [id, c] of Object.entries(chars)) {
      expect(c.spe, id).toBeTruthy();
      const n = c.spe!.frames.length;
      const sp = c.anims.speciale!;
      for (const list of [sp.f, sp.cible, sp.proj, sp.retour, sp.rayon]) {
        for (const i of list ?? []) expect(i < n, `${id} : case ${i} / ${n}`).toBe(true);
      }
      // dans les limites de la planche (2048 au plus, budget mémoire : 6 Mo refusés par l'outil)
      const [w, h] = c.spe!.size as [number, number];
      expect(w <= 2048 && h <= 2048, id).toBe(true);
      for (const r of c.spe!.frames) expect(r[0]! + r[2]! <= w && r[1]! + r[3]! <= h, id).toBe(true);
    }
  });
  it('la planche de la spéciale se retire de la mémoire comme les autres', () => {
    expect(isEvictable('hds-assassins-2')).toBe(true);
  });
});
