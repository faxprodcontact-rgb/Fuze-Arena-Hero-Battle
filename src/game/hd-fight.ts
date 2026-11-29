// Personnages animés au combat : les planches VECTORIELLES de refonte-graphique/ui-moderne/jeu_export_vecto.py
// (public/art/vecto/jeu/, vecto-anim.ts) et leur chorégraphie ; les effets reçus des sorts d'équipe
// (refonte-graphique/ui-moderne/effets/recus.py : public/art/vecto/fx/, vecto-fx.ts). Le personnage est dessiné
// « en place » : c'est le jeu qui le déplace (corps à corps), fait voler le projectile jusqu'à la vraie cible (tir) et
// pose l'impact sur la cible.
import Phaser from 'phaser';
import type { Hit, SkillDef } from '../core/battle/types';
import type { Element } from '../core/types';
import { VECTO_ANIM } from './vecto-anim';
import { VECTO_FX } from './vecto-fx';
import { meleeTempo, plainTempo, tirTempo } from './hd-tempo';
import { artUrl } from './art-url';
import { forgetImage, needImage } from './texture-budget';

type Rect = readonly number[];
/** Une animation exportée (voir l'en-tête de vecto-anim.ts). */
interface Anim {
  genre: 'pose' | 'melee' | 'tir' | 'sort' | 'rayon' | 'equipe';
  ms: readonly number[];
  f: readonly number[];
  coup?: number;
  cible?: readonly number[];
  portee?: number;
  haut?: number;
  charge?: readonly number[];
  avance?: readonly number[];
  elan?: readonly number[];
  proj?: readonly number[];
  projMs?: readonly number[];
  depart?: number;
  bouche?: readonly number[];
  vitesse?: number;
  pente?: number;
  arc?: number;
  rase?: number;
  retour?: readonly number[];
  retourDe?: number;
  rayon?: readonly number[];
  longueur?: number;
  /** le projectile suit la courbe de son vol (il bascule), au lieu de garder l'angle du départ */
  suit?: number;
}
interface Char {
  name: string;
  /** pixels de la planche par pixel du dessin (cases en pixels de la planche) */
  up: number;
  top: number;
  avant?: number;
  sol: readonly number[];
  frames: readonly Rect[];
  /** La planche de la spéciale (29/11 : art/vecto/jeu/<id>-s.webp, chargée juste avant le sort ; ses cases). */
  spe?: { size: readonly number[]; frames: readonly Rect[] };
  anims: { pose: Anim; attaque: Anim; speciale: Anim };
}
interface Fx {
  ms: readonly number[];
  dos: readonly number[];
  devant: readonly number[];
  frames: readonly Rect[];
  eclat: readonly [string, Record<string, number>];
  /** pixels de la planche par pixel du dessin */
  up: number;
}
/** L'avant du corps d'un ennemi « ordinaire » (pixels du dessin) : celui que les animateurs ont imaginé en face. */
const AVANT = 40;
const CHARS = VECTO_ANIM.chars as unknown as Record<string, Char>;
const FXS = VECTO_FX.fx as unknown as Record<string, Fx>;
/** Les éléments dans le nom des effets reçus (public/art/vecto/fx/<effet>-<élément>.webp). */
const FX_ELEMENT: Record<Element, string> = { fire: 'feu', wind: 'vent', water: 'eau', earth: 'terre' };
/** La lumière de la charge, à la couleur de l'élément (douce : elle se reconnaît sans éblouir). */
const CHARGE_COLOR: Record<Element, number> = { fire: 0xffa04a, wind: 0x8cf0c0, water: 0x7cc4ff, earth: 0xe8c070 };
/** L'éclat des sorts spéciaux (28/11, « plus spectaculaires, plus lumineux ») : la couleur vive de l'élément (halo de
 * l'impact, éclats), plus franche que celle de la charge. */
const BURST_COLOR: Record<Element, number> = { fire: 0xff7a1e, wind: 0x2ee6a0, water: 0x35a8ff, earth: 0xf0a830 };

export const hasHd = (id: string): boolean => id in CHARS;
export const hdChar = (id: string): Char => CHARS[id]!;

/** Ce qu'une scène de combat prête au metteur en scène HD. */
export interface HdView {
  unit: { id: string; side: 'hero' | 'enemy'; element: Element; boss?: boolean };
  body: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Container;
  homeX: number;
  homeY: number;
  hd?: HdActor;
}
export interface HdHost {
  view(id: string): HdView | undefined;
  allies(side: 'hero' | 'enemy'): HdView[];
  showHit(hit: Hit, big: boolean): void;
  recoil(v: HdView, dir: number, px: number, t: number): void;
  flash(x: number, y: number, color: number, r: number, t: number): void;
  feetY: number;
}

/** Les planches de spéciale introuvables (la copie claude.ai n'a pas la place de les porter : 511 fichiers au plus) :
 * on ne les redemande pas, la spéciale se joue alors avec les images de l'attaque. */
const missing = new Set<string>();
/** Les planches de spéciale demandées, pas encore arrivées. */
const pending = new Set<string>();
const watched = new WeakSet<object>();

/** Charge la planche d'un personnage HD (et, pour un sort d'équipe, les effets reçus de son élément). */
export function loadHd(scene: Phaser.Scene, id: string, element: Element) {
  // une demande d'un combat précédent, perdue en route (scène fermée avant l'arrivée) : on pourra redemander
  pending.delete(`hds-${id}`);
  needImage(scene, `hd-${id}`, artUrl(`art/vecto/jeu/${id}.webp`));
  if (CHARS[id]?.anims.speciale.genre === 'equipe') {
    for (const key of Object.keys(FXS)) {
      if (key.endsWith(`-${FX_ELEMENT[element]}`)) needImage(scene, `hdfx-${key}`, artUrl(`art/vecto/fx/${key}.webp`));
    }
  }
}

/** Les cases d'une planche (une seule fois par texture ; en pixels de la planche). */
function cut(scene: Phaser.Scene, key: string, rects: readonly Rect[]) {
  const tex = scene.textures.get(key);
  if (tex.has('0')) return;
  rects.forEach((r, i) => tex.add(String(i), 0, r[0]!, r[1]!, r[2]!, r[3]!));
}

/**
 * Pose la case `i` d'une planche : son coin haut-gauche à (ax, ay) × k du repère (pieds, bout du projectile…) ;
 * `up` : pixels de la planche par pixel du dessin.
 */
function setCell(img: Phaser.GameObjects.Image, key: string, rects: readonly Rect[], i: number, k: number, up: number) {
  if (i < 0) {
    img.setVisible(false);
    return;
  }
  const r = rects[i]!;
  img.setTexture(key, String(i)).setOrigin(0).setPosition(r[4]! * k, r[5]! * k).setScale(k / up).setVisible(true);
}

/**
 * Le décalage (en x) qui garde dans l'écran les images `cells` posées en `x` (retournées si `dir` < 0) : un sort trop large
 * pour la place du bord (sort d'équipe au bord gauche, impact sur l'ennemi du bord droit) est rentré d'autant (contrôle du 28/11).
 */
function keepInside(rects: readonly Rect[], cells: readonly number[], x: number, dir: number, k: number, up: number, width: number): number {
  let lo = Infinity, hi = -Infinity;
  for (const c of cells) {
    if (c < 0) continue;
    const r = rects[c]!;
    const a = r[4]! * k, b = a + (r[2]! / up) * k;
    lo = Math.min(lo, dir > 0 ? x + a : x - b);
    hi = Math.max(hi, dir > 0 ? x + b : x - a);
  }
  if (lo === Infinity) return 0;
  const M = 4;
  return Math.max(0, M - lo) - Math.max(0, hi - (width - M));
}

/** Un éclat (losange effilé, cœur blanc, bord de l'élément) : une petite texture par élément, partagée. */
function shardTexture(scene: Phaser.Scene, element: Element): string {
  const key = `hd-shard-${element}`;
  if (scene.textures.exists(key)) return key;
  const c = scene.textures.createCanvas(key, 28, 10)!;
  const ctx = c.getContext();
  const col = BURST_COLOR[element];
  const rgb = `${(col >> 16) & 255},${(col >> 8) & 255},${col & 255}`;
  const g = ctx.createLinearGradient(0, 0, 28, 0);
  g.addColorStop(0, `rgba(${rgb},0)`);
  g.addColorStop(0.45, `rgba(${rgb},1)`);
  g.addColorStop(1, `rgba(${rgb},1)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, 5); ctx.lineTo(19, 0.5); ctx.lineTo(28, 5); ctx.lineTo(19, 9.5); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,250,0.95)';
  ctx.beginPath();
  ctx.moveTo(9, 5); ctx.lineTo(20, 3); ctx.lineTo(25, 5); ctx.lineTo(20, 7); ctx.closePath();
  ctx.fill();
  c.refresh();
  return key;
}

/**
 * L'impact d'un sort spécial : grande lumière de l'élément à cœur blanc (lumière ajoutée), flaque de lumière au sol,
 * éclats qui jaillissent et retombent (directions irrégulières : jamais une couronne de rayons).
 */
function specialBurst(scene: Phaser.Scene, x: number, y: number, gy: number, depth: number, element: Element, t: number) {
  const key = glowTexture(scene);
  const col = BURST_COLOR[element];
  const halo = scene.add.image(x, y, key).setTint(col).setBlendMode(Phaser.BlendModes.ADD).setDepth(depth).setDisplaySize(70, 70).setAlpha(0.95);
  const core = scene.add.image(x, y, key).setBlendMode(Phaser.BlendModes.ADD).setDepth(depth + 1).setDisplaySize(34, 34).setAlpha(0.9);
  const pool = scene.add.image(x, gy, key).setTint(col).setBlendMode(Phaser.BlendModes.ADD).setDepth(depth - 1).setDisplaySize(90, 20).setAlpha(0.8);
  scene.tweens.add({ targets: halo, displayWidth: 170, displayHeight: 170, alpha: 0, duration: 420 * t, ease: 'Cubic.easeOut', onComplete: () => halo.destroy() });
  scene.tweens.add({ targets: core, displayWidth: 90, displayHeight: 90, alpha: 0, duration: 260 * t, ease: 'Quad.easeOut', onComplete: () => core.destroy() });
  scene.tweens.add({ targets: pool, displayWidth: 190, displayHeight: 34, alpha: 0, duration: 560 * t, ease: 'Quad.easeOut', onComplete: () => pool.destroy() });
  const sk = shardTexture(scene, element);
  const n = 9;
  for (let i = 0; i < n; i++) {
    // vers le haut surtout, chaque éclat à sa façon (angle, vitesse, taille tirés au hasard : c'est un décor, pas une règle)
    const a = -Math.PI / 2 + (i / (n - 1) - 0.5) * 2.6 + (Math.random() - 0.5) * 0.35;
    const v = 46 + Math.random() * 50;
    const s = 0.55 + Math.random() * 0.6;
    const img = scene.add.image(x, y, sk).setBlendMode(Phaser.BlendModes.ADD).setDepth(depth + 1).setScale(s).setRotation(a);
    const d = (360 + Math.random() * 200) * t;
    scene.tweens.addCounter({
      from: 0, to: 1, duration: d, ease: 'Linear',
      onUpdate: (tw) => {
        const u = tw.getValue() ?? 0;
        const vx = Math.cos(a) * v, vy = Math.sin(a) * v;
        // il file, ralentit, puis retombe (pesanteur douce)
        const px = x + vx * (1 - (1 - u) ** 2), py = y + vy * (1 - (1 - u) ** 2) + 70 * u * u;
        img.setPosition(px, py).setRotation(Math.atan2(vy + 140 * u, vx)).setAlpha(1 - u * u).setScale(s * (1 - 0.5 * u));
      },
      onComplete: () => img.destroy(),
    });
  }
}

/** Lumière douce (dégradé rond) partagée par toutes les charges. */
function glowTexture(scene: Phaser.Scene): string {
  const key = 'hd-glow';
  if (scene.textures.exists(key)) return key;
  const c = scene.textures.createCanvas(key, 128, 128)!;
  const ctx = c.getContext();
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  c.refresh();
  return key;
}

type AnimName = keyof Char['anims'];
type Play = { name: AnimName; ms: number[]; i: number; t: number; loop: boolean; onFrame?: (i: number) => void; onTick?: (i: number, u: number) => void; onEnd?: () => void };

/** Un personnage HD : une image dans son conteneur (retourné pour les ennemis), qui joue ses animations. */
export class HdActor {
  readonly img: Phaser.GameObjects.Image;
  readonly key: string;
  readonly ch: Char;
  /** Taille d'un pixel du dessin, en unités du jeu. */
  readonly k: number;
  /** Pixels de la planche par pixel du dessin. */
  readonly up: number;
  private play?: Play;
  /** Figé (il tombe) : plus aucune image ne change. */
  private halted = false;
  /** Vitesse de la respiration (ralenti : 0,5) ; les coups gardent leur tempo. */
  poseRate = 1;
  private glow?: { back: Phaser.GameObjects.Image; ground: Phaser.GameObjects.Image; lit: Phaser.GameObjects.Image; t: number; on: boolean; a: number };
  /** La planche de la spéciale (29/11) : sa clé, et combien de sorts en cours s'en servent encore. */
  readonly speKey: string;
  private speUses = 0;

  constructor(private scene: Phaser.Scene, readonly fig: Phaser.GameObjects.Container, readonly id: string, k: number, private element: Element) {
    this.key = `hd-${id}`;
    this.speKey = `hds-${id}`;
    this.ch = CHARS[id]!;
    this.k = k;
    this.up = this.ch.up;
    cut(scene, this.key, this.ch.frames);
    this.img = scene.add.image(0, 0, this.key, '0');
    fig.add(this.img);
    const pose = this.ch.anims.pose;
    this.start('pose', pose.ms.slice(), true);
    this.play!.i = Math.floor(Math.random() * pose.f.length);
    this.show();
  }

  /** La planche et les cases d'une animation (la spéciale a les siennes depuis le 29/11). */
  sheet(name: AnimName): { key: string; frames: readonly Rect[] } {
    if (name !== 'speciale' || !this.ch.spe) return { key: this.key, frames: this.ch.frames };
    cut(this.scene, this.speKey, this.ch.spe.frames);
    return { key: this.speKey, frames: this.ch.spe.frames };
  }

  /** Vrai si l'animation peut se jouer tout de suite (la planche de la spéciale est arrivée). */
  ready(name: AnimName): boolean {
    return name !== 'speciale' || !this.ch.spe || this.scene.textures.exists(this.speKey);
  }

  /**
   * La spéciale approche (jauge à moitié pleine) : on charge sa planche, si elle n'est pas déjà là. Sans elle (pas encore
   * arrivée, introuvable), la spéciale se joue avec les images de l'attaque.
   */
  wantSpecial() {
    const key = this.speKey;
    if (!this.ch.spe || missing.has(key) || pending.has(key) || this.scene.textures.exists(key)) return;
    const load = this.scene.load;
    if (!watched.has(load)) {
      watched.add(load);
      load.on('loaderror', (file: Phaser.Loader.File) => {
        if (!file.key.startsWith('hds-')) return;
        missing.add(file.key);
        pending.delete(file.key);
      });
      load.on('filecomplete', (key: string) => pending.delete(key));
      // une image qui arrive illisible (une page d'erreur à la place) ne donne ni l'un ni l'autre : quand le chargeur a fini,
      // ce qui est encore attendu sans être arrivé est introuvable
      const tex = this.scene.textures;
      load.on('complete', () => {
        for (const k of pending) if (!tex.exists(k)) missing.add(k);
        pending.clear();
      });
    }
    pending.add(key);
    needImage(this.scene, key, artUrl(`art/vecto/jeu/${this.id}-s.webp`));
    if (!load.isLoading()) load.start();
  }

  /** Un sort commence (`+1`) ou s'achève (`-1`) avec la planche de la spéciale ; plus aucun : elle est retirée. */
  useSpecial(n: 1 | -1) {
    this.speUses = Math.max(0, this.speUses + n);
    if (this.speUses > 0 || this.play?.name === 'speciale' || !this.scene.textures.exists(this.speKey)) return;
    forgetImage(this.scene, this.speKey);
    this.scene.textures.remove(this.speKey);
  }

  /** Joue une animation ; `ms` = durée de chaque image (déjà divisée par la vitesse du combat). */
  start(name: AnimName, ms: number[], loop = false, cb: Pick<Play, 'onFrame' | 'onTick' | 'onEnd'> = {}) {
    this.play = { name, ms, i: 0, t: 0, loop, ...cb };
    this.show();
    cb.onFrame?.(0);
  }

  private show() {
    const p = this.play!;
    const a = this.ch.anims[p.name];
    const sh = this.sheet(p.name);
    setCell(this.img, sh.key, sh.frames, a.f[p.i]!, this.k, this.up);
    const ch = a.charge;
    this.setCharge(!!ch && p.name !== 'pose' && p.i >= ch[0]! && p.i <= ch[1]!);
  }

  /** Il tombe : l'image s'arrête, la lumière de charge s'éteint tout de suite. */
  halt() {
    this.halted = true;
    if (this.glow) {
      this.glow.back.destroy();
      this.glow.ground.destroy();
      this.glow.lit.destroy();
      this.glow = undefined;
    }
  }

  /** Il se relève : il reprend sa respiration. */
  resume() {
    this.halted = false;
    this.start('pose', this.ch.anims.pose.ms.slice(), true);
  }

  update(dt: number) {
    const p = this.play;
    if (!p || this.halted) return;
    p.t += p.name === 'pose' ? dt * this.poseRate : dt;
    while (p.t >= p.ms[p.i]!) {
      p.t -= p.ms[p.i]!;
      p.i += 1;
      if (p.i >= p.ms.length) {
        if (p.loop) p.i = 0;
        else {
          const end = p.onEnd;
          this.start('pose', this.ch.anims.pose.ms.slice(), true);
          end?.();
          return;
        }
      }
      this.show();
      p.onFrame?.(p.i);
    }
    p.onTick?.(p.i, Math.min(1, p.t / p.ms[p.i]!));
    this.updateGlow(dt);
  }

  /** La charge : un halo doux de l'élément derrière lui, une flaque de lumière au sol, le dessin qui s'éclaire un peu, en pulsant. */
  private setCharge(on: boolean) {
    if (on && !this.glow) {
      const key = glowTexture(this.scene);
      const color = CHARGE_COLOR[this.element];
      const h = this.ch.top * this.k;
      const back = this.scene.add.image(0, -h * 0.48, key).setTint(color).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
      back.setDisplaySize(h * 1.35, h * 1.45);
      const ground = this.scene.add.image(0, 0, key).setTint(color).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
      ground.setDisplaySize(h * 1.6, h * 0.32);
      const lit = this.scene.add.image(0, 0, this.img.texture.key, this.img.frame.name).setOrigin(0).setBlendMode(Phaser.BlendModes.ADD).setTint(color).setAlpha(0);
      this.fig.addAt(ground, 0);
      this.fig.addAt(back, 0);
      this.fig.add(lit);
      this.glow = { back, ground, lit, t: 0, on: true, a: 0 };
    }
    if (this.glow) this.glow.on = on;
  }

  private updateGlow(dt: number) {
    const g = this.glow;
    if (!g) return;
    g.t += dt;
    g.a = Phaser.Math.Clamp(g.a + (g.on ? dt / 140 : -dt / 220), 0, 1);
    if (!g.on && g.a <= 0) {
      g.back.destroy();
      g.ground.destroy();
      g.lit.destroy();
      this.glow = undefined;
      return;
    }
    // la charge de la spéciale (plus forte depuis le 28/11 : on doit sentir le sort monter)
    const pulse = 0.5 + 0.5 * Math.sin(g.t / 110);
    g.back.setAlpha(g.a * (0.5 + 0.22 * pulse));
    g.ground.setAlpha(g.a * (0.62 + 0.25 * pulse));
    const h = this.ch.top * this.k * (1.0 + 0.1 * pulse);
    g.back.setDisplaySize(h * 1.35, h * 1.45);
    g.ground.setDisplaySize(h * 1.6, h * 0.32);
    // le dessin lui-même s'éclaire (même image, en lumière ajoutée)
    g.lit.setTexture(this.img.texture.key, this.img.frame.name).setPosition(this.img.x, this.img.y).setScale(this.img.scaleX, this.img.scaleY).setVisible(this.img.visible);
    g.lit.setAlpha(g.a * (0.2 + 0.18 * pulse));
  }
}

/**
 * La mise en scène d'un coup HD. Renvoie sa durée (ms réelles) : le combat attend la fin avant le coup suivant.
 * `which` : attaque de base ou spéciale ; `hits` : ce que les règles ont décidé.
 */
export function hdStrike(scene: Phaser.Scene, host: HdHost, src: HdView, which: 'attaque' | 'speciale', hits: Hit[], speed: number, skill?: SkillDef): number {
  const actor = src.hd!;
  // la spéciale a sa planche à elle (29/11), chargée quand la jauge passe la moitié ; pas encore arrivée (ou introuvable) :
  // le sort se joue avec les images de l'attaque, et garde son éclat
  const shown: 'attaque' | 'speciale' = which === 'speciale' && !actor.ready('speciale') ? 'attaque' : which;
  if (shown === 'speciale') actor.useSpecial(1);
  const total = strike(scene, host, src, which, shown, hits, speed, skill);
  if (shown === 'speciale') scene.time.delayedCall(total + 400 / speed, () => actor.useSpecial(-1));
  else if (which === 'speciale') {
    // les images de l'attaque ne montrent que les ennemis : les soins et bonus du sort sur les alliés, au milieu du geste
    const mine = hits.filter((h) => host.view(h.target)?.unit.side === src.unit.side);
    if (mine.length) scene.time.delayedCall(total / 2, () => mine.forEach((h) => host.showHit(h, false)));
  }
  return total;
}

function strike(scene: Phaser.Scene, host: HdHost, src: HdView, which: 'attaque' | 'speciale', shown: 'attaque' | 'speciale', hits: Hit[], speed: number, skill?: SkillDef): number {
  const actor = src.hd!;
  const a = actor.ch.anims[shown];
  const { key: SK, frames: FR } = actor.sheet(shown);
  const dir = src.unit.side === 'hero' ? 1 : -1;
  const k = actor.k;
  const sp = speed;
  // attaque de base : tempo commun à tous (hd-tempo.ts) ; spéciale : les durées de l'animateur
  const even = shown === 'attaque';
  let ms = plainTempo(a, sp, even);
  const coup = a.coup ?? 0;
  const color = CHARGE_COLOR[src.unit.element];
  // les cibles touchées (une seule fois chacune), dans l'ordre des règles
  const targets: { v: HdView; hits: Hit[] }[] = [];
  for (const h of hits) {
    const v = host.view(h.target);
    if (!v) continue;
    const t = targets.find((x) => x.v === v);
    if (t) t.hits.push(h);
    else targets.push({ v, hits: [h] });
  }
  const foes = targets.filter((t) => t.v.unit.side !== src.unit.side);
  const friends = targets.filter((t) => t.v.unit.side === src.unit.side);
  const feet = (v: HdView) => ({ x: v.body.x, y: v.body.y + host.feetY });
  const T = (i: number) => ms.slice(0, i).reduce((s, m) => s + m, 0);
  let total = T(ms.length);

  /** Les images « sur la cible » d'une animation, posées aux pieds de la cible (retournées comme le lanceur). */
  const onTarget = (v: HdView, from: number, delay: number, dx = 0) => {
    const cells = a.cible;
    if (!cells || !cells.slice(from).some((c) => c >= 0)) return 0;
    const c = scene.add.container(0, 0).setDepth(v.body.depth + 2);
    const img = scene.add.image(0, 0, SK, '0');
    c.add(img).setScale(dir, 1).setVisible(false);
    dx += keepInside(FR, cells.slice(from), v.homeX + dx, dir, k, actor.up, scene.scale.width);
    let t = delay;
    for (let i = from; i < cells.length; i++) {
      const at = t;
      scene.time.delayedCall(at, () => {
        const p = feet(v);
        c.setPosition(p.x + dx, p.y).setVisible(true).setDepth(v.body.depth + 2);
        setCell(img, SK, FR, cells[i]!, k, actor.up);
      });
      t += ms[i]!;
    }
    scene.time.delayedCall(t, () => c.destroy());
    return t - delay;
  };
  /** Le coup porte : chiffres, recul, éclair doux (s'il n'y a pas d'impact dessiné). */
  const land = (tg: { v: HdView; hits: Hit[] }, drawn: boolean) => {
    tg.hits.forEach((h) => host.showHit(h, which === 'speciale'));
    if (tg.hits.some((h) => h.kind === 'damage')) {
      host.recoil(tg.v, dir, which === 'speciale' ? 18 : 10, 1 / sp);
      const p = feet(tg.v);
      if (which === 'speciale') {
        // l'éclat de la spéciale : grand éclair de l'élément à cœur blanc, éclats, secousse plus forte
        host.flash(p.x - dir * 6, p.y - (a.haut ?? 40) * k, BURST_COLOR[src.unit.element], drawn ? 14 : 24, 1 / sp);
        specialBurst(scene, p.x - dir * 6, p.y - (a.haut ?? 40) * k, p.y, tg.v.body.depth + 3, src.unit.element, 1 / sp);
        scene.cameras.main.shake(190 / sp, 0.0075);
      } else host.flash(p.x - dir * 6, p.y - (a.haut ?? 40) * k, color, drawn ? 14 : 24, 1 / sp);
    }
  };

  if (a.genre === 'melee' && foes.length) {
    const dst = foes[0]!.v;
    const av = a.avance;
    // la distance de l'animation, plus la carrure de la cible quand elle est plus large qu'un homme (crabe, araignée…)
    const bulk = Math.max(0, (dst.hd?.ch.avant ?? AVANT) - AVANT) * (dst.hd?.k ?? k);
    const reach = Math.max(56, ((a.portee ?? 100) - (av ? av[coup]! : 0)) * k + bulk);
    const home = { x: src.homeX, y: src.homeY };
    const strike = { x: dst.homeX - dir * reach, y: dst.homeY };
    const dist = Math.hypot(strike.x - home.x, strike.y - home.y);
    // les durées : l'élan (dessiné ou non) a le temps de couvrir la vraie distance, au tempo commun pour une attaque de base
    const tp = meleeTempo(a, dist, sp, even);
    ms = tp.ms;
    const { back, overlap, hop } = tp;
    let frac: (i: number, u: number) => number;
    if (!hop) {
      // le personnage avance au rythme que l'animateur a dessiné (l'élan cuit dans le GIF, ramené à la vraie distance)
      const f = av!.map((x) => Phaser.Math.Clamp(x / Math.max(1, av![coup]!), 0, 1));
      frac = (i, u) => f[i]! + ((f[i + 1] ?? 0) - f[i]!) * u;
    } else {
      // pas d'élan dessiné : il bondit jusqu'à la cible pendant la préparation du coup, puis revient en courant
      const t0 = T(tp.e0), t1 = T(tp.e1);
      frac = (i, u) => {
        const t = T(i) + u * ms[i]!;
        const x = Phaser.Math.Clamp((t - t0) / Math.max(1, t1 - t0), 0, 1);
        return x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2;
      };
    }
    // le retour en courant (sans élan dessiné) : après l'animation, ou pendant la fin de la récupération (attaque de base)
    let returning = false;
    const goBack = () => {
      if (returning) return;
      returning = true;
      scene.tweens.add({ targets: src.body, x: home.x, y: home.y, duration: back, ease: 'Quad.easeInOut',
        onUpdate: (tw) => { src.body.y -= Math.sin(Math.PI * tw.progress) * 10; },
        onComplete: () => src.body.setDepth(home.y) });
    };
    if (back > 0 && overlap > 0) scene.time.delayedCall(T(ms.length) - overlap, goBack);
    actor.start(shown, ms, false, {
      onTick: (i, u) => {
        if (returning) return;
        const fr = frac(i, u);
        // sans élan dessiné, un petit bond pendant la course (les pieds quittent le sol)
        const lift = hop && i < coup ? Math.sin(Math.PI * fr) * 14 : 0;
        src.body.setPosition(home.x + (strike.x - home.x) * fr, home.y + (strike.y - home.y) * fr - lift);
        src.body.setDepth(Math.max(home.y + (strike.y - home.y) * fr, dst.homeY) + 1);
      },
      onFrame: (i) => {
        if (i === coup) foes.forEach((t) => land(t, !!a.cible && a.cible[coup]! >= 0));
      },
      onEnd: () => {
        if (back > 0) goBack();
        else src.body.setPosition(home.x, home.y).setDepth(home.y);
      },
    });
    // la 1re cible : ce qui est posé sur elle suit le lanceur, qui frappe de plus loin une cible large (`bulk`), pour que
    // l'arme coupée à `coupe` (export) se recolle exactement
    foes.forEach((t, n) => onTarget(t.v, 0, n * 60 / sp, n ? 0 : -dir * bulk));
    total = T(ms.length) + back - overlap;
    return total;
  }

  // il lance de sa place (tout sauf le corps à corps) : si son sort sortirait de l'écran, il s'avance d'autant le temps du sort
  let nudge = 0;
  let backHome: Phaser.Time.TimerEvent | undefined;
  const nudgeBack = () => {
    backHome?.remove();
    const home = src.homeX;
    backHome = scene.time.delayedCall(T(ms.length) + 60 / sp, () => scene.tweens.add({ targets: src.body, x: home, duration: 220 / sp, ease: 'Quad.easeInOut' }));
  };
  if (a.genre !== 'melee') {
    nudge = keepInside(FR, a.f, src.homeX, dir, k, actor.up, scene.scale.width);
    if (nudge) {
      scene.tweens.add({ targets: src.body, x: src.homeX + nudge, duration: 140 / sp, ease: 'Quad.easeOut' });
      nudgeBack();
    }
  }

  if (a.genre === 'tir' && a.proj && foes.length) {
    const dep = a.depart ?? 0;
    // il tire de sa place : le départ et l'arrivée se calculent tout de suite (la cible peut reculer d'un pas, pas plus)
    const p0 = { x: src.homeX + nudge + dir * a.bouche![0]! * k, y: src.homeY + host.feetY + a.bouche![1]! * k };
    const path = (tg: { v: HdView }) => {
      // au ras du sol (vague, pics) : il garde sa hauteur au-dessus du sol jusqu'aux pieds de la cible
      const p1 = { x: tg.v.homeX - dir * 8, y: tg.v.homeY + host.feetY + (a.rase ? a.bouche![1]! * k : -(a.haut ?? 40) * k) };
      const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
      return { p1, fly: Phaser.Math.Clamp((dist / Math.max(60, (a.vitesse ?? 400) * k)) * 1000, 140, 650) / sp };
    };
    // le personnage suit son projectile : les images du vol durent le temps du vol jusqu'à la première cible (le
    // coup tombe quand il arrive) ; l'arme qui revient (boomerang) met le même temps pour revenir
    const first = path(foes[0]!);
    const tp = tirTempo(a, first.fly, sp, even);
    ms = tp.ms;
    first.fly = tp.fly;
    if (nudge) nudgeBack();
    const ret = a.retour, r0 = a.retourDe ?? 0;
    total = T(ms.length);
    actor.start(shown, ms, false, {});
    const tDep = T(dep);
    foes.forEach((tg, n) => {
      const delay = tDep + n * 70 / sp;
      const { p1, fly } = n ? path(tg) : first;
      const after = a.cible ? ms.slice(coup).reduce((s, m) => s + m, 0) : 220 / sp;
      total = Math.max(total, delay + fly + after);
      scene.time.delayedCall(delay, () => {
        const c = scene.add.container(p0.x, p0.y).setDepth(Math.max(src.body.depth, tg.v.body.depth) + 3);
        const img = scene.add.image(0, 0, SK, '0');
        c.add(img);
        const ang = a.rase ? 0 : Math.atan2(p1.y - p0.y, Math.abs(p1.x - p0.x)) - (a.pente ?? 0);
        c.setScale(dir, 1).setRotation(dir * ang);
        const pm = (a.projMs ?? []).map((m) => m / sp);
        const loop = a.proj!.length > 1 ? a.proj!.slice(1) : a.proj!;
        const lms = a.proj!.length > 1 ? pm.slice(1) : pm;
        setCell(img, SK, FR, a.proj![0]!, k, actor.up);
        const arc = a.rase ? 0 : (a.arc ?? 0) * k;
        scene.tweens.addCounter({
          from: 0, to: 1, duration: fly, ease: 'Linear',
          onUpdate: (tw) => {
            const u = tw.getValue() ?? 0;
            const el = tw.elapsed;
            if (el >= (pm[0] ?? 0)) {
              const per = lms.reduce((s, m) => s + m, 0) || 1;
              let r = (el - (pm[0] ?? 0)) % per, j = 0;
              while (r >= lms[j]! && j < lms.length - 1) r -= lms[j++]!;
              setCell(img, SK, FR, loop[j]!, k, actor.up);
            }
            c.setPosition(p0.x + (p1.x - p0.x) * u, p0.y + (p1.y - p0.y) * u - arc * 4 * u * (1 - u));
            // il bascule le long de sa cloche (monte, puis pique sur la cible)
            if (a.suit && arc) c.setRotation(dir * Math.atan2(p1.y - p0.y - arc * 4 * (1 - 2 * u), Math.abs(p1.x - p0.x)));
          },
          onComplete: () => {
            c.destroy();
            const drawn = onTarget(tg.v, coup, 0) > 0;
            land(tg, drawn);
          },
        });
      });
    });
    if (ret) {
      // l'arme revient de la première cible jusqu'à la main, en jouant ses images du retour
      const tg = foes[0]!.v;
      const q0 = { x: tg.homeX - dir * 8, y: tg.homeY + host.feetY - (a.haut ?? 40) * k };
      const t0 = T(r0), dur = T(r0 + ret.length) - t0;
      const c = scene.add.container(q0.x, q0.y).setScale(dir, 1).setVisible(false);
      const img = scene.add.image(0, 0, SK, '0');
      c.add(img);
      scene.time.delayedCall(t0, () => {
        // la 1re image du retour AVANT de la montrer (sinon la case 0, le corps au repos, apparaît un instant sur la cible)
        setCell(img, SK, FR, ret[0]!, k, actor.up);
        c.setDepth(Math.max(src.body.depth, tg.body.depth) + 3).setVisible(true);
        scene.tweens.addCounter({
          from: 0, to: 1, duration: dur, ease: 'Sine.easeIn',
          onUpdate: (tw) => {
            const u = tw.getValue() ?? 0;
            setCell(img, SK, FR, ret[Math.min(ret.length - 1, Math.floor((tw.elapsed / Math.max(1, dur)) * ret.length))]!, k, actor.up);
            c.setPosition(q0.x + (p0.x - q0.x) * u, q0.y + (p0.y - q0.y) * u);
          },
          onComplete: () => c.destroy(),
        });
      });
    }
    return total + 100 / sp;
  }

  if (a.genre === 'equipe') {
    actor.start(shown, ms, false, {});
    const tCoup = T(coup);
    const fx = receptionFx(skill, src.unit.element);
    let end = 0;
    friends.forEach((tg, n) => {
      const d = tCoup + n * 60 / sp;
      scene.time.delayedCall(d, () => tg.hits.forEach((h) => host.showHit(h, false)));
      fx.forEach((name, m) => { end = Math.max(end, d + m * 180 / sp + playReception(scene, tg.v, name, k, sp, d + m * 180 / sp, host.feetY)); });
    });
    return Math.max(total, end);
  }

  // 'sort' et 'rayon' : il lance sur place, l'effet apparaît sur chaque cible (le jet s'étire jusqu'à elle)
  actor.start(shown, ms, false, {});
  const tCoup = T(coup);
  foes.forEach((tg, n) => {
    const d = n * 60 / sp;
    const drawn = onTarget(tg.v, 0, d) > 0;
    scene.time.delayedCall(tCoup + d, () => land(tg, drawn));
    if (a.genre === 'rayon' && a.rayon) beam(scene, host, src, tg.v, a, actor, ms, dir, d, SK, FR);
  });
  return total + (foes.length - 1) * 60 / sp;
}

/** Le jet (souffle, rayon) : chaque image part de la bouche, tournée vers la cible et étirée jusqu'à elle. */
function beam(scene: Phaser.Scene, host: HdHost, src: HdView, dst: HdView, a: Anim, actor: HdActor, ms: number[], dir: number, delay: number, SK: string, FR: readonly Rect[]) {
  const k = actor.k;
  const c = scene.add.container(0, 0).setVisible(false);
  const img = scene.add.image(0, 0, SK, '0');
  c.add(img);
  let t = delay;
  a.rayon!.forEach((cell, i) => {
    scene.time.delayedCall(t, () => {
      if (cell < 0) {
        c.setVisible(false);
        return;
      }
      const p0 = { x: src.body.x + dir * a.bouche![0]! * k, y: src.body.y + host.feetY + a.bouche![1]! * k };
      const p1 = { x: dst.body.x, y: dst.body.y + host.feetY - (a.haut ?? 40) * k };
      const len = Math.hypot(p1.x - p0.x, p1.y - p0.y);
      // étiré jusqu'à la cible ; un peu plus épais quand il va loin (étiré seulement en long, il paraîtrait écrasé).
      // Jusqu'à ×6 : depuis l'écart du 26/11, un jet vers le rang du fond doit s'étirer ×4,5 à ×5 (à ×3, il s'arrêtait
      // en chemin, loin de la cible)
      let stretch = Phaser.Math.Clamp(len / Math.max(20, (a.longueur ?? 100) * k), 0.5, 6);
      // (29/11, reste de la revue : le rayon d'Ophira vers l'ennemi du bord droit) le bout du rayon (sa lueur, au-delà de
      // la cible) ne sort plus de l'écran : le rayon s'allonge un peu moins, sans jamais perdre plus d'un cinquième
      const r = FR[cell]!;
      const far = (r[4]! + r[2]! / actor.up) * k;
      const room = dir > 0 ? scene.scale.width - 4 - p0.x : p0.x - 4;
      if (far > 0 && far * stretch > room) stretch = Math.max(stretch * 0.8, room / far);
      c.setPosition(p0.x, p0.y).setScale(dir * stretch, Phaser.Math.Clamp(Math.sqrt(stretch), 0.85, 1.35)).setRotation(dir * Math.atan2(p1.y - p0.y, Math.abs(p1.x - p0.x)))
        .setDepth(Math.max(src.body.depth, dst.body.depth) + 3).setVisible(true);
      setCell(img, SK, FR, cell, k, actor.up);
    });
    t += ms[i]!;
  });
  scene.time.delayedCall(t, () => c.destroy());
}

/** Les effets reçus par les alliés, d'après ce que fait la compétence (soin, purification, résurrection…). */
function receptionFx(skill: SkillDef | undefined, element: Element): string[] {
  const el = FX_ELEMENT[element];
  const out: string[] = [];
  for (const e of skill?.effects ?? []) {
    const name = e.type === 'heal' ? 'soin' : e.type === 'cleanse' ? 'purification' : e.type === 'revive' ? 'resurrection'
      : e.type === 'shield' ? 'bouclier' : e.type === 'energy' ? 'energie'
        : e.type === 'status' && e.status === 'atkUp' ? 'attaque' : e.type === 'status' && e.status === 'defUp' ? 'defense'
          : e.type === 'status' && e.status === 'regen' ? 'regeneration' : '';
    if (name && name !== 'resurrection' && !out.includes(name)) out.push(name);
  }
  return out.map((n) => `${n}-${el}`).filter((n) => n in FXS);
}

/** Un effet reçu sur un allié : le calque de dos derrière lui, celui de devant devant lui, l'éclat en lumière ajoutée. */
function playReception(scene: Phaser.Scene, v: HdView, name: string, k: number, sp: number, delay: number, feetY: number): number {
  const fx = FXS[name];
  const key = `hdfx-${name}`;
  if (!fx || !scene.textures.exists(key)) return 0;
  cut(scene, key, fx.frames);
  const kk = v.hd?.k ?? k;
  const mk = (dz: number) => {
    const c = scene.add.container(0, 0).setVisible(false);
    const img = scene.add.image(0, 0, key, '0');
    c.add(img);
    return { c, img, dz };
  };
  const back = mk(-1), front = mk(1);
  const [col, per] = fx.eclat;
  const glow = scene.add.image(0, 0, glowTexture(scene)).setBlendMode(Phaser.BlendModes.ADD).setTint(Phaser.Display.Color.HexStringToColor(col).color).setVisible(false);
  let t = delay;
  // un allié tout au bord : l'effet est rentré dans l'écran (mesuré une fois, au début, là où il se tient alors)
  let inset: number | undefined;
  fx.ms.forEach((m, i) => {
    scene.time.delayedCall(t, () => {
      inset ??= keepInside(fx.frames, [...fx.dos, ...fx.devant], v.body.x, 1, kk, fx.up, scene.scale.width);
      const x = v.body.x + inset, y = v.body.y + feetY;
      for (const L of [back, front]) {
        L.c.setPosition(x, y).setDepth(v.body.depth + L.dz).setVisible(true);
        setCell(L.img, key, fx.frames, (L === back ? fx.dos : fx.devant)[i]!, kk, fx.up);
      }
      const p = per[String(i)] ?? 0;
      glow.setPosition(x, y - 55).setDisplaySize(130, 150).setDepth(v.body.depth + 2).setVisible(p > 0).setAlpha(p / 45);
    });
    t += m / sp;
  });
  scene.time.delayedCall(t, () => { back.c.destroy(); front.c.destroy(); glow.destroy(); });
  return t - delay;
}
