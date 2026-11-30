// Sons et musique (29/11/2026, demande du propriétaire : musiques calmes « chill house », effets pour les coups et les
// sorts). D'où viennent les sons : outils-audio/SOURCES.md ; les refaire : outils-audio/fabrique_sons.py.
//
// - Effets : UNE planche (sons.ts, GÉNÉRÉ ; public/art/audio/sons.mp3) décodée une fois, jouée par Web Audio : plusieurs
//   sons à la fois, sans retard. Le même son au plus toutes les 60 ms (un sort qui touche 5 ennemis = un seul « coup »)
//   et au plus 8 sons en même temps.
// - Musiques : un lecteur <audio> par morceau (lu au fil de l'eau, pas décodé en entier : peu de mémoire), branché sur
//   Web Audio pour le volume (sur iPhone, le volume d'un <audio> ne se règle pas), fondu d'un morceau à l'autre.
// - Les navigateurs n'autorisent le son qu'après un toucher : tout démarre au premier toucher (`startAudio`, main.tsx).
//   Jeu caché (autre appli) : la musique s'arrête, elle reprend au retour.
// - Réglages : s.settings.sound (effets) et s.settings.music (musique), dans les Réglages.
import { artUrl } from './art-url';
import { GROUPES, SONS, SONS_URL, type Groupe, type Musique, type Son } from './sons';
import { getState, subscribe } from './state/store';

/** Volume des effets et de la musique (la musique reste en fond, sous les effets). */
const SFX_VOL = 0.5; // (29/11, le propriétaire : « les bruitages moins forts aussi » : 0,9 → 0,5)
const MUSIC_VOL = 0.42;
/** Durée du fondu d'un morceau à l'autre (s). */
const FADE = 0.9;
const MIN_GAP = 0.06;
/** (29/11, le propriétaire : « toujours le même bruit, agaçant ») les sons d'attaque de base attendent plus longtemps
 * avant de rejouer : 10 combattants qui frappent ensemble ne font plus un mitraillage. */
const COMBAT_GAP: Partial<Record<Groupe | Son, number>> = { hit: 0.12, swing: 0.22, shoot: 0.22, cast: 0.22, miss: 0.2, heal: 0.15, shield: 0.15 };
const MAX_VOICES = 8;

/** Le type de combat (state/actions.ts, BattleRequest) : seulement ce qui choisit la musique. */
interface BattleLike {
  kind: string;
  damageMode?: boolean;
}

/** La musique de l'écran : accueil, menus, combat, ou Événement / boss. */
export function musicFor(tab: string, battle?: BattleLike | null): Musique {
  if (battle) return battle.kind === 'event' || battle.kind === 'guildBoss' || battle.damageMode ? 'evenement' : 'combat';
  return tab === 'campaign' ? 'accueil' : 'menus';
}

/** Le son d'un sort spécial, selon l'élément de celui qui le lance. */
export function spellSound(element: string): Son {
  return element === 'fire' ? 'spell-fire' : element === 'water' ? 'spell-water' : element === 'earth' ? 'spell-earth'
    : element === 'wind' ? 'spell-wind' : 'spell-magic';
}

/** Un son précis : une des versions au hasard pour un groupe (`hit` → hit-1…hit-5), sinon le son lui-même. */
export function pickSound(name: Son | Groupe): Son {
  const list = (GROUPES as Record<string, readonly Son[]>)[name];
  return list ? list[Math.floor(Math.random() * list.length)]! : (name as Son);
}

/** Le temps minimal entre deux fois le même son (ou le même groupe), en secondes. */
export function minGap(name: Son | Groupe): number {
  return COMBAT_GAP[name] ?? MIN_GAP;
}

// ---- le moteur (navigateur seulement) ----

let ctx: AudioContext | null = null;
let sfxBus: GainNode | null = null;
let musicBus: GainNode | null = null;
let sheet: AudioBuffer | null = null;
let loading = false;
const lastAt = new Map<Son | Groupe, number>();
let voices = 0;

/** La musique que l'écran demande, et les morceaux déjà ouverts (on reprend où on en était). */
let wanted: Musique | null = null;
let playing: Musique | null = null;
const tracks = new Map<Musique, { el: HTMLAudioElement; gain: GainNode }>();
let hidden = false;

const settings = () => getState().settings;

function context(): AudioContext | null {
  if (ctx) return ctx;
  // iPhone en mode silencieux (30/11, le propriétaire : « je n'entends plus les bruitages, que les musiques ») : Safari
  // coupe le son de Web Audio (les bruitages) mais laisse jouer les <audio> (la musique). En séance « lecture », les deux
  // jouent pareil, comme la musique (Safari 17 et plus, application comprise ; sans effet ailleurs).
  const session = (navigator as { audioSession?: { type: string } }).audioSession;
  if (session) {
    try { session.type = 'playback'; } catch { /* ancien Safari : rien */ }
  }
  const AC = (globalThis as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext
    ?? (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  sfxBus = ctx.createGain();
  sfxBus.gain.value = SFX_VOL;
  sfxBus.connect(ctx.destination);
  musicBus = ctx.createGain();
  musicBus.gain.value = MUSIC_VOL;
  musicBus.connect(ctx.destination);
  return ctx;
}

async function loadSheet(): Promise<void> {
  const c = ctx;
  if (!c || sheet || loading) return;
  loading = true;
  try {
    const data = await fetch(artUrl(SONS_URL)).then((r) => r.arrayBuffer());
    sheet = await c.decodeAudioData(data);
  } catch {
    loading = false; // on réessaiera au prochain toucher
  }
}

/** Joue un effet (rien si les sons sont coupés, ou avant le premier toucher). Un groupe (`hit`) : une version au hasard. */
export function sfx(name: Son | Groupe, volume = 1): void {
  const c = ctx;
  if (!c || !sheet || !sfxBus || c.state !== 'running' || !settings().sound) return;
  const now = c.currentTime;
  if (now - (lastAt.get(name) ?? -1) < minGap(name) || voices >= MAX_VOICES) return;
  lastAt.set(name, now);
  const [start, dur] = SONS[pickSound(name)];
  const src = c.createBufferSource();
  src.buffer = sheet;
  // les coups qui se répètent sonnent un peu différemment à chaque fois
  if (name === 'hit' || name === 'swing' || name === 'shoot') src.playbackRate.value = 0.94 + Math.random() * 0.12;
  const g = c.createGain();
  g.gain.value = volume;
  src.connect(g).connect(sfxBus);
  voices++;
  src.onended = () => {
    voices--;
    g.disconnect();
  };
  src.start(0, start, dur);
}

function track(name: Musique): { el: HTMLAudioElement; gain: GainNode } | null {
  const c = ctx;
  if (!c || !musicBus) return null;
  let t = tracks.get(name);
  if (!t) {
    const el = new Audio(artUrl(`art/audio/musique-${name}.mp3`));
    el.loop = true;
    el.preload = 'auto';
    const gain = c.createGain();
    gain.gain.value = 0;
    c.createMediaElementSource(el).connect(gain).connect(musicBus);
    t = { el, gain };
    tracks.set(name, t);
  }
  return t;
}

function fadeTo(g: GainNode, v: number): void {
  const c = ctx!;
  g.gain.cancelScheduledValues(c.currentTime);
  g.gain.setValueAtTime(g.gain.value, c.currentTime);
  g.gain.linearRampToValueAtTime(v, c.currentTime + FADE);
}

/** Joue la musique demandée (ou aucune : musique coupée, jeu caché), avec un fondu. */
function applyMusic(): void {
  const c = ctx;
  if (!c) return;
  const target = settings().music && !hidden ? wanted : null;
  if (target === playing) {
    const t = target ? tracks.get(target) : undefined;
    if (t?.el.paused) void t.el.play().catch(() => undefined);
    return;
  }
  if (playing) {
    const old = tracks.get(playing)!;
    fadeTo(old.gain, 0);
    window.setTimeout(() => {
      if (playing !== old.el.dataset.name) old.el.pause();
    }, FADE * 1000 + 50);
  }
  playing = target;
  if (!target) return;
  const t = track(target);
  if (!t) return;
  t.el.dataset.name = target;
  void t.el.play().catch(() => undefined);
  fadeTo(t.gain, 1);
}

/** La musique de l'écran affiché (app.tsx). */
export function setMusic(name: Musique | null): void {
  wanted = name;
  applyMusic();
}

/** Au premier toucher (et à chaque toucher ensuite : un appel téléphonique peut avoir suspendu le son). */
function unlock(): void {
  const c = context();
  if (!c) return;
  if (c.state !== 'running') void c.resume().then(applyMusic, () => undefined);
  void loadSheet();
  applyMusic();
}

let started = false;
/** À lancer une fois au démarrage (main.tsx). */
export function startAudio(): void {
  if (started || typeof document === 'undefined') return;
  started = true;
  document.addEventListener('pointerdown', unlock, true);
  // un petit bruit sous le doigt pour chaque bouton (un autre pour les onglets du bas)
  document.addEventListener('click', (e) => {
    const b = (e.target as Element | null)?.closest?.('button');
    if (b && !(b as HTMLButtonElement).disabled) sfx(b.closest('.tabbar') ? 'tab' : 'tap');
  }, true);
  document.addEventListener('keydown', unlock, true);
  document.addEventListener('visibilitychange', () => {
    hidden = document.visibilityState === 'hidden';
    applyMusic();
  });
  // réglages changés (musique coupée ou remise)
  let was = settings().music;
  subscribe(() => {
    if (settings().music !== was) {
      was = settings().music;
      applyMusic();
    }
  });
}
