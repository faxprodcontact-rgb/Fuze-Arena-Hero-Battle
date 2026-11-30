// Moteur de combat unique (29/11/2026) : un seul jeu Phaser pour toute l'appli. Les dessins restent en mémoire d'un
// combat à l'autre, sous un plafond : au-delà, les moins récemment vus sont retirés (texture-budget.ts).
import { describe, expect, it } from 'vitest';
import { REST_BUDGET, TEXTURE_BUDGET, isEvictable, needImage, noteTextures, toEvict, toRest, type TexInfo } from '../src/game/texture-budget';
import { Turns } from '../src/game/turns';
import { StageCore, type GameLike, type SceneLike } from '../src/game/stage-core';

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

  it('le jeu endormi (menus) ne garde qu’une petite part : jamais les spéciales, le dernier écran en dernier', () => {
    const t: TexInfo[] = [
      { key: 'icons', bytes: 18 * MB, lastUsed: 0 },
      { key: 'hd-vieux', bytes: 10 * MB, lastUsed: 1 },
      { key: 'hds-x', bytes: 4 * MB, lastUsed: 3 },
      { key: 'vxf-decor', bytes: 12 * MB, lastUsed: 3 },
      { key: 'hd-a', bytes: 8 * MB, lastUsed: 3 },
      { key: 'hd-b', bytes: 8 * MB, lastUsed: 3 },
    ];
    expect(REST_BUDGET).toBe(24 * MB);
    // la spéciale, puis le plus ancien, puis du dernier écran juste ce qu’il faut ; les pictos restent
    expect(toRest(t)).toEqual(['hds-x', 'hd-vieux', 'vxf-decor']);
  });

  it('sous le plafond, rien n’est retiré', () => {
    const t: TexInfo[] = [
      { key: 'hd-a', bytes: 20 * MB, lastUsed: 1 },
      { key: 'hd-b', bytes: 20 * MB, lastUsed: 2 },
    ];
    expect(toEvict(t, new Set())).toEqual([]);
    expect(TEXTURE_BUDGET).toBe(48 * MB);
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

describe('jeu partagé (stage-core.ts, revue du 29/11)', () => {
  // un faux jeu Phaser : une scène qui n'a rien à charger se crée tout de suite au démarrage (comme Phaser)
  function fakeGame(running = true) {
    const ready: (() => void)[] = [];
    const scenes = new Map<string, SceneLike & { created: (() => void)[] }>();
    const log: string[] = [];
    const g: GameLike & { log: string[]; scenes: typeof scenes; fireReady: () => void } = {
      log,
      scenes,
      isRunning: running,
      events: { once: (_e: string, fn: () => void) => ready.push(fn) },
      fireReady: () => { g.isRunning = true; ready.splice(0).forEach((f) => f()); },
      scene: {
        isProcessing: false,
        add(key: string, _cls: unknown, autoStart?: boolean) {
          if (scenes.has(key)) throw new Error('duplicate key ' + key);
          const created: (() => void)[] = [];
          const sc = { sys: { settings: { key } }, events: { once: (_e: string, fn: () => void) => created.push(fn) }, created };
          scenes.set(key, sc);
          log.push('add ' + key);
          if (autoStart) g.scene.start(key);
          return sc;
        },
        start(key: string) { log.push('start ' + key); scenes.get(key)!.created.splice(0).forEach((f) => f()); },
        stop(key: string) { log.push('stop ' + key); },
        remove(key: string) { log.push('remove ' + key); scenes.delete(key); },
        getScenes: () => [...scenes.values()],
      },
      loop: { sleep: () => void log.push('sleep'), wake: () => void log.push('wake') },
    };
    return g;
  }
  function setup() {
    const queue: (() => void)[] = [];
    const noted: string[] = [];
    const core = new StageCore((sc) => noted.push(sc.sys.settings.key), (fn) => queue.push(fn));
    const flush = () => { while (queue.length) queue.shift()!(); };
    return { core, noted, flush };
  }

  it('les dessins sont notés même quand la scène se crée tout de suite (rien de nouveau à charger)', () => {
    const { core, noted, flush } = setup();
    const g = fakeGame();
    core.run(g, 'idle', class {}, {});
    flush();
    expect(noted).toEqual(['idle']);
  });

  it('l’arrêt tardif d’un ancien écran ne touche pas le nouveau', () => {
    const { core, flush } = setup();
    const g = fakeGame();
    const stopIdle = core.run(g, 'idle', class {}, {});
    core.run(g, 'skill', class {}, {});
    stopIdle();
    flush();
    expect([...g.scenes.keys()]).toEqual(['skill']);
    expect(g.log.at(-1)).not.toBe('sleep');
  });

  it('un écran arrêté avant que le jeu soit prêt ne démarre jamais', () => {
    const { core, flush } = setup();
    const g = fakeGame(false);
    const stop = core.run(g, 'battle', class {}, {});
    stop();
    g.fireReady();
    flush();
    expect(g.scenes.size).toBe(0);
  });

  it('après une erreur pendant une image (image jamais finie, boucle morte), le prochain écran repart', () => {
    const { core, flush } = setup();
    const g = fakeGame();
    g.scene.isProcessing = true; // resté vrai : Phaser n'a pas fini son image
    core.run(g, 'idle', class {}, {});
    flush();
    expect(g.scene.isProcessing).toBe(false);
    expect([...g.scenes.keys()]).toEqual(['idle']);
    const i = g.log.lastIndexOf('wake');
    expect(i).toBeGreaterThan(0);
    expect(g.log[i - 1]).toBe('sleep'); // la boucle est relancée (endormie puis réveillée)
  });

  it('l’arrêt n’est jamais immédiat (il vient souvent d’un toucher ou d’une image de la scène elle-même)', () => {
    const { core, flush } = setup();
    const g = fakeGame();
    const stop = core.run(g, 'battle', class {}, {});
    flush();
    stop();
    expect(g.scenes.has('battle')).toBe(true);
    flush();
    expect(g.scenes.has('battle')).toBe(false);
    expect(g.log.at(-1)).toBe('sleep');
  });
});
