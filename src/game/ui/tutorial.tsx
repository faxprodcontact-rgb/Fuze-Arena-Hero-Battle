// Tutoriel des premières minutes (refait le 29/11, demande du propriétaire) :
//   - à chaque demande, une main montre où toucher, avec une phrase courte du hibou (jamais une demande sans la main) ;
//   - une seule chose à faire : tout le reste de l'écran est bloqué (un cache troué autour de l'endroit montré) ;
//   - entre deux demandes (une animation, le combat), tout est bloqué et rien ne s'affiche : pas de superposition ;
//   - on ne peut pas le passer ; s'il est interrompu (l'appli relancée au milieu), il reprend à l'étape qui convient.
// Les étapes : le premier tirage (un héros au hasard, on commence sans héros), le premier combat, le coffre de butin,
// monter le héros d'un niveau, le cadeau de bienvenue (10 invocations), l'invocation ×10, la section.
import { useEffect, useRef, useState } from 'preact/hooks';
import { cloudStatus, onCloudStatus } from '../cloud-save';
import { t } from '../i18n';
import { primeTutorialLoot, setTutorial, tutorialGift } from '../state/actions';
import { useGame } from '../state/store';
import { Art } from './kit';
import { open } from './nav';

interface Step {
  /** Ce qu'il faut toucher (sélecteur CSS). */
  sel: string;
  /** La phrase du hibou (clé de i18n.ts, `tuto.<say>`). */
  say: string;
  /** Si l'endroit à toucher a disparu (l'appli relancée au milieu) : l'étape où reprendre (-1 = fin). */
  lost: number;
}

export const TUTORIAL_STEPS: Step[] = [
  { sel: '.tabbar-btn:nth-child(3)', say: 'summonTab', lost: 0 }, // 0 invoquer
  { sel: '.tuto-summon1', say: 'summon1', lost: 0 }, // 1 le premier tirage
  { sel: '.reveal-ok', say: 'firstHero', lost: 3 }, // 2 fin du tirage
  { sel: '.tabbar-btn:nth-child(1)', say: 'campaignTab', lost: 3 }, // 3 campagne
  { sel: '.dock-fight', say: 'fight', lost: 3 }, // 4 combattre
  { sel: '.prep .btn-fight', say: 'prep', lost: 3 }, // 5 lancer le combat
  { sel: '.modal .btn-green', say: 'won', lost: 3 }, // 6 fin du combat
  { sel: '.dock-chest', say: 'chest', lost: 3 }, // 7 coffre de butin (LOOT_STEP : il se remplit un peu)
  { sel: '.modal .btn-green', say: 'loot', lost: 9 }, // 8
  { sel: '.tabbar-btn:nth-child(2)', say: 'heroesTab', lost: 9 }, // 9 héros
  { sel: '.grid .hcard', say: 'pickHero', lost: 9 }, // 10
  { sel: '.tuto-levelup', say: 'levelUp', lost: 9 }, // 11
  { sel: '.hx-act-back', say: 'back', lost: 13 }, // 12
  { sel: '.modal .btn-green', say: 'giftSay', lost: 14 }, // 13 le cadeau de bienvenue (GIFT_STEP : la fenêtre s'ouvre seule)
  { sel: '.tabbar-btn:nth-child(3)', say: 'summonTab10', lost: 14 }, // 14 invoquer
  { sel: '.tuto-summon10', say: 'summon10', lost: 14 }, // 15
  { sel: '.reveal-ok', say: 'team', lost: 17 }, // 16
  { sel: '.tabbar-btn:nth-child(2)', say: 'heroesTab2', lost: 17 }, // 17 héros
  { sel: '.hall-formation', say: 'formation', lost: 17 }, // 18 la section
  { sel: '.prep .prep-bar .btn', say: 'best', lost: 17 }, // 19 la meilleure section
  { sel: '.prep .prep-head .x', say: 'done', lost: -1 }, // 20
];
/** L'étape où le cadeau de bienvenue s'ouvre de lui-même. */
const GIFT_STEP = 13;
/** L'étape du coffre : il reçoit un peu de butin (sinon, juste après le premier combat, il serait vide). */
const LOOT_STEP = 7;
/** Sans l'endroit à toucher pendant ce temps (hors combat et tirage), on reprend à l'étape `lost`. */
const LOST_MS = 4000;
/** Juste après le lancement du jeu (relancé au milieu du tutoriel) : on reprend plus vite (29/11 : 4 s d'écran bloqué). */
const LOST_FIRST_MS = 1200;
/**
 * Sortie de secours (décision du propriétaire, 29/11) : si plus rien n'est à toucher depuis 15 s (hors combat et tirage),
 * par exemple un bouton renommé que le guide ne trouve plus, un bouton discret permet de continuer sans le guide.
 */
const STUCK_MS = 15000;
let firstRun = true;

/** Le dernier élément visible (la fenêtre du dessus est la dernière de la page). */
function target(sel: string): HTMLElement | null {
  const all = [...document.querySelectorAll<HTMLElement>(sel)].filter((el) => {
    const r = el.getBoundingClientRect();
    // (un bouton encore caché par son animation d'arrivée, comme OK à la fin du tirage, n'est pas encore montré)
    if (r.width <= 0 || r.height <= 0 || getComputedStyle(el).visibility === 'hidden') return false;
    // au moins en partie dans l'écran (un élément tout entier hors de l'écran ne compte pas)
    return r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  });
  return all[all.length - 1] ?? null;
}

/** L'endroit montré ; `top` / `bottom` : la zone que la bulle ne doit pas couvrir (la fenêtre entière s'il est dans une fenêtre). */
type Box = { x: number; y: number; w: number; h: number; top: number; bottom: number };
const same = (a: Box | null, b: Box | null) =>
  !!a && !!b && Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1 && Math.abs(a.w - b.w) < 1 && Math.abs(a.h - b.h) < 1;

export function TutorialHand() {
  const s = useGame();
  const step = s.tutorial ?? -1;
  // (29/11) pendant « Quelle partie garder ? » (sauvegarde en ligne), le tutoriel s'efface : la fenêtre restait dessous
  const [cloud, setCloud] = useState(cloudStatus());
  useEffect(() => onCloudStatus(() => setCloud(cloudStatus())), []);
  const active = s.named && step >= 0 && step < TUTORIAL_STEPS.length && cloud !== 'ask';
  // l'endroit montré, seulement une fois immobile (fin des animations d'arrivée) : la main ne saute pas
  const [box, setBox] = useState<Box | null>(null);
  const advanced = useRef(-1);
  // la dernière fois qu'un endroit à toucher était visible (sortie de secours, STUCK_MS)
  const lastSeen = useRef(performance.now());
  const [stuck, setStuck] = useState(false);

  // le cadeau de bienvenue : sa fenêtre s'ouvre d'elle-même (son bouton OK passe à l'étape suivante)
  useEffect(() => {
    if (!active || step !== GIFT_STEP) return;
    const gain = tutorialGift();
    if (gain) open({ type: 'gain', title: t('tuto.gift'), gain });
  }, [active, step]);

  // le coffre : un peu de butin d'avance, pour qu'il ne soit pas vide
  useEffect(() => {
    if (active && step === LOOT_STEP) primeTutorialLoot();
  }, [active, step]);

  useEffect(() => {
    if (!active) return;
    const { sel, lost } = TUTORIAL_STEPS[step]!;
    const lostAfter = firstRun ? LOST_FIRST_MS : LOST_MS;
    firstRun = false;
    setBox(null);
    advanced.current = -1;
    let seen: Box | null = null;
    let since = performance.now();
    let missing = performance.now();
    let raf = 0;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const el = target(sel);
      const now = performance.now();
      if (!el) {
        seen = null;
        setBox(null);
        // pendant un combat ou un tirage, on attend ; sinon, l'endroit a disparu : on reprend plus haut
        if (document.querySelector('.battle, .sr-screen')) {
          missing = now;
          lastSeen.current = now;
        } else if (now - lastSeen.current > STUCK_MS) setStuck(true);
        if (document.querySelector('.battle, .sr-screen')) missing = now;
        else if (now - missing > lostAfter && advanced.current !== step) {
          missing = now;
          if (lost !== step) {
            advanced.current = step;
            setTutorial(lost);
          }
        }
        return;
      }
      missing = now;
      lastSeen.current = now;
      setStuck(false);
      const r = el.getBoundingClientRect();
      // dans une fenêtre (butin, cadeau) : la bulle se met hors de la fenêtre, pour ne pas cacher ce qu'on gagne
      const z = el.closest('.modal')?.getBoundingClientRect();
      const keep = z && z.height < innerHeight * 0.7 ? z : r;
      const b = { x: r.left, y: r.top, w: r.width, h: r.height, top: Math.min(keep.top, r.top), bottom: Math.max(keep.bottom, r.bottom) };
      if (!same(b, seen)) {
        seen = b;
        since = now;
        setBox(null);
      } else if (now - since > 180) setBox((old) => (same(old, b) ? old : b));
    };
    raf = requestAnimationFrame(frame);
    // Toucher l'endroit montré = étape suivante (après que le jeu a traité le toucher).
    const onClick = (e: Event) => {
      const el = e.target as Element | null;
      if (!el?.closest(sel) || advanced.current === step) return;
      advanced.current = step;
      setBox(null);
      setTimeout(() => setTutorial(step + 1 >= TUTORIAL_STEPS.length ? -1 : step + 1), 0);
    };
    document.addEventListener('click', onClick, true);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('click', onClick, true);
    };
  }, [active, step]);

  if (!active) return null;
  // tout est bloqué, sauf l'endroit montré
  const stop = (e: Event) => {
    e.preventDefault();
    e.stopPropagation();
  };
  const block = (style: Record<string, string>) => (
    <div class="tuto-block" style={style} onPointerDown={stop} onClick={stop} onTouchStart={stop} onMouseDown={stop} />
  );
  if (!box) {
    return (
      <div class="tuto-layer">
        {block({ left: '0', top: '0', right: '0', bottom: '0' })}
        {stuck && (
          <button class="tuto-exit bt bt-ardoise bt-s" onClick={() => {
            // le guide ne trouve plus où montrer : on le quitte, sans rien perdre (le cadeau de bienvenue est donné s'il manque)
            setTutorial(-1);
            const gain = tutorialGift();
            if (gain) open({ type: 'gain', title: t('tuto.gift'), gain });
          }}>{t('tuto.exit')}</button>
        )}
      </div>
    );
  }
  const { x, y, w, h, top, bottom } = box;
  const W = innerWidth, H = innerHeight;
  // la bulle du hibou : du côté où il y a le plus de place, sans jamais couvrir l'endroit montré, la main ni la fenêtre
  const below = H - bottom > top;
  const bw = Math.min(330, W - 24);
  const bx = Math.max(12, Math.min(W - bw - 12, x + w / 2 - bw / 2));
  const bubble = below ? { top: `${Math.max(bottom + 12, y + h + Math.min(70, h / 2 + 62))}px` } : { bottom: `${H - top + 16}px` };
  return (
    <div class="tuto-layer">
      {block({ left: '0', top: '0', width: `${W}px`, height: `${Math.max(0, y)}px` })}
      {block({ left: '0', top: `${y + h}px`, width: `${W}px`, bottom: '0' })}
      {block({ left: '0', top: `${y}px`, width: `${Math.max(0, x)}px`, height: `${h}px` })}
      {block({ left: `${x + w}px`, top: `${y}px`, right: '0', height: `${h}px` })}
      <div key={step} class="tuto-ring" style={{ left: `${x - 6}px`, top: `${y - 6}px`, width: `${w + 12}px`, height: `${h + 12}px` }}>
        <span class="tuto-hand" style={{ left: `${w / 2 + 6}px`, top: `${h / 2 + 6}px` }}><Art name="hand" size={56} /></span>
      </div>
      <div key={`b${step}`} class={`tuto-say${below ? ' below' : ''}`} style={{ left: `${bx}px`, width: `${bw}px`, ...bubble }}>
        <Art class="tuto-say-owl" name={step === TUTORIAL_STEPS.length - 1 || step === 2 || step === 16 ? 'owl-happy' : 'owl-point'} />
        <p>{t(`tuto.${TUTORIAL_STEPS[step]!.say}`)}</p>
      </div>
    </div>
  );
}
