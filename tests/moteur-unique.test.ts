// Moteur de combat unique (29/11/2026) : un seul jeu Phaser pour toute l'appli. Les dessins restent en mémoire d'un
// combat à l'autre, sous un plafond : au-delà, les moins récemment vus sont retirés (texture-budget.ts).
import { describe, expect, it } from 'vitest';
import { TEXTURE_BUDGET, isEvictable, toEvict, type TexInfo } from '../src/game/texture-budget';

const MB = 1024 * 1024;

describe('plafond des dessins', () => {
  it('seuls les dessins de personnages, têtes, effets et décors peuvent être retirés', () => {
    for (const k of ['hd-knights-8', 'hdfx-soin-eau', 'tete-angels-6', 'v-angels-6', 'vxf-kael', 'vxf-kael-anim']) {
      expect(isEvictable(k), k).toBe(true);
    }
    for (const k of ['icons', 'hd-glow', 'hd-shard-fire', 'hud-btn-galet', '__DEFAULT']) {
      expect(isEvictable(k), k).toBe(false);
    }
  });

  it('sous le plafond, rien n’est retiré', () => {
    const t: TexInfo[] = [
      { key: 'hd-a', bytes: 20 * MB, lastUsed: 1 },
      { key: 'hd-b', bytes: 20 * MB, lastUsed: 2 },
    ];
    expect(toEvict(t, new Set())).toEqual([]);
    expect(TEXTURE_BUDGET).toBe(64 * MB);
  });

  it('au-dessus : le plus ancien d’abord, et on s’arrête dès que ça tient', () => {
    const t: TexInfo[] = [
      { key: 'hd-b', bytes: 30 * MB, lastUsed: 2 },
      { key: 'hd-a', bytes: 30 * MB, lastUsed: 1 },
      { key: 'hd-c', bytes: 30 * MB, lastUsed: 3 },
    ];
    expect(toEvict(t, new Set(), 64 * MB)).toEqual(['hd-a']);
  });

  it('jamais un dessin de l’écran affiché, même le plus ancien', () => {
    const t: TexInfo[] = [
      { key: 'hd-a', bytes: 30 * MB, lastUsed: 1 },
      { key: 'hd-b', bytes: 30 * MB, lastUsed: 2 },
      { key: 'hd-c', bytes: 30 * MB, lastUsed: 3 },
    ];
    expect(toEvict(t, new Set(['hd-a']), 64 * MB)).toEqual(['hd-b']);
  });

  it('jamais un dessin commun (il ne compte pas) ; si ça ne tient pas, on retire ce qu’on peut', () => {
    const t: TexInfo[] = [
      { key: 'icons', bytes: 50 * MB, lastUsed: 0 },
      { key: 'hd-a', bytes: 30 * MB, lastUsed: 1 },
      { key: 'hd-b', bytes: 50 * MB, lastUsed: 2 },
      { key: 'hd-c', bytes: 30 * MB, lastUsed: 3 },
    ];
    expect(toEvict(t, new Set(['hd-b', 'hd-c']), 64 * MB)).toEqual(['hd-a']);
    // les dessins communs ne comptent pas dans le plafond
    expect(toEvict(t.slice(0, 3), new Set(['hd-b']), 64 * MB)).toEqual(['hd-a']);
    expect(toEvict([t[0]!, t[1]!], new Set(), 64 * MB)).toEqual([]);
  });
});
