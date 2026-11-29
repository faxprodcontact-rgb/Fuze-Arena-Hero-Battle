// Moteur de combat unique (29/11/2026) : un seul jeu Phaser pour toute l'appli. Les dessins restent en mémoire d'un
// combat à l'autre, sous un plafond : au-delà, les moins récemment vus sont retirés (texture-budget.ts).
import { describe, expect, it } from 'vitest';
import { TEXTURE_BUDGET, isEvictable, needImage, noteTextures, toEvict, type TexInfo } from '../src/game/texture-budget';
import { Turns } from '../src/game/turns';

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

describe('tours de parole', () => {
  it('l’arrêt tardif d’un ancien écran ne touche pas le nouveau', () => {
    const t = new Turns();
    const a = t.begin();
    const b = t.begin();
    expect(t.isCurrent(a)).toBe(false);
    expect(t.isCurrent(b)).toBe(true);
  });

  it('un écran arrêté n’est plus le tour en cours', () => {
    const t = new Turns();
    const a = t.begin();
    t.end(a);
    expect(t.isCurrent(a)).toBe(false);
    // finir un ancien tour ne finit pas le tour en cours
    const b = t.begin();
    t.end(a);
    expect(t.isCurrent(b)).toBe(true);
    expect(t.none()).toBe(false);
    t.end(b);
    expect(t.none()).toBe(true);
  });
});

describe('dessins de la scène affichée', () => {
  // un faux gestionnaire de dessins partagé par deux scènes (le même jeu) ; 1 unité = 1 Mo
  function fakeGame(existing: Record<string, number> = {}) {
    const tex = new Map(Object.entries(existing));
    const loaded: string[] = [];
    const textures = {
      exists: (k: string) => tex.has(k),
      getTextureKeys: () => [...tex.keys()],
      get: (k: string) => ({ source: [{ width: 1024, height: (tex.get(k) ?? 0) * 256 }] }),
      remove: (k: string) => void tex.delete(k),
    };
    const scene = () => ({ textures, load: { image: (k: string) => void (loaded.push(k), tex.set(k, 30)) } }) as never;
    return { scene, tex, loaded };
  }

  it('un dessin déjà en mémoire n’est pas rechargé ; ceux de l’écran affiché restent, même anciens', () => {
    const g = fakeGame({ icons: 50 });
    const s1 = g.scene();
    needImage(s1, 'hd-s1', 'a.webp');
    needImage(s1, 'tete-s1', 'b.webp');
    expect(noteTextures(s1)).toEqual([]);
    const s2 = g.scene();
    needImage(s2, 'hd-s2', 'c.webp');
    needImage(s2, 'tete-s1', 'b.webp'); // déjà là
    expect(g.loaded).toEqual(['hd-s1', 'tete-s1', 'hd-s2']);
    expect(noteTextures(s2)).toEqual(['hd-s1']);
    expect([...g.tex.keys()].sort()).toEqual(['hd-s2', 'icons', 'tete-s1']);
  });
});
