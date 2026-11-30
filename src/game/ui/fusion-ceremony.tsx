// L'animation de la fusion (30/11, demande du propriétaire : « une animation de fusion qui s'effectue ») :
// 1. les héros sacrifiés, posés en cercle, volent l'un après l'autre dans le héros, qui bat à chaque arrivée ;
// 2. un éclair de la couleur de son élément (un anneau qui s'élargit, la carte qui blanchit) ;
// 3. le héros revient avec ses nouvelles étoiles, la nouvelle étoile éclate en grand, le halo tourne derrière.
// Toucher l'écran ferme (dès la fin). Tout en CSS (transform, opacity), sans flou : léger pour l'iPhone (sections/fusion-anim.css).
import { createPortal } from 'preact/compat';
import { useEffect, useState } from 'preact/hooks';
import { heroDef } from '../../core/data/heroes';
import type { Hero } from '../../core/types';
import { ELEMENT_COLOR } from '../art';
import { Halo } from './anim';
import { Btn, HeroCard } from './kit';
import { signUrl } from './px';
import './sections/fusion-anim.css';

export interface Ceremony {
  before: Hero;
  after: Hero;
  consumed: Hero[];
}

const START = 300, GAP = 140, FLY = 520;

export function FusionCeremony({ c, onClose }: { c: Ceremony; onClose: () => void }) {
  const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // l'instant de l'éclair : quand le dernier sacrifié est arrivé
  const flash = START + Math.max(0, c.consumed.length - 1) * GAP + FLY;
  const [phase, setPhase] = useState<'gather' | 'flash' | 'done'>(calm ? 'done' : 'gather');
  useEffect(() => {
    if (calm) return;
    const a = setTimeout(() => setPhase('flash'), flash);
    const b = setTimeout(() => setPhase('done'), flash + 260);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  const [canClose, setCanClose] = useState(calm);
  useEffect(() => {
    if (calm) return;
    const t = setTimeout(() => setCanClose(true), flash + 1100);
    return () => clearTimeout(t);
  }, []);
  const color = ELEMENT_COLOR[heroDef(c.before.defId).element];
  const n = c.consumed.length;
  // posée sur la page entière (au-dessus des barres du haut et du bas), pas dans la fenêtre Fusion
  return createPortal(
    <div class={`fz-overlay fz-${phase}`} style={{ '--fz': color } as never} onClick={() => canClose && onClose()}>
      <div class="fz-stage">
        {phase === 'done' && <Halo size={300} color={color} class="fz-halo" />}
        {/* l'anneau de l'éclair */}
        {phase !== 'gather' && <span class="fz-ring" />}
        {/* il bat à chaque arrivée d'un sacrifié */}
        <div class="fz-card" style={phase === 'gather' ? { animation: `fz-beat ${GAP}ms ease-out ${START + FLY - 40}ms ${n}` } : undefined}>
          <HeroCard hero={phase === 'done' ? c.after : c.before} />
          {phase !== 'gather' && <span class="fz-white" />}
          {phase === 'done' && <img class="fz-star" src={signUrl('star')} alt="" />}
        </div>
        {phase === 'gather' && c.consumed.map((h, i) => {
          // en cercle autour du héros, en commençant en haut
          const a = -Math.PI / 2 + (i * 2 * Math.PI) / Math.max(1, n);
          return (
            <span class="fz-in" style={{ '--dx': `${Math.cos(a) * 140}px`, '--dy': `${Math.sin(a) * 175}px`, animationDelay: `${START + i * GAP}ms` } as never}>
              <HeroCard hero={h} small />
            </span>
          );
        })}
      </div>
      {canClose && <div class="fz-ok"><Btn kind="gold" onClick={onClose}>OK</Btn></div>}
    </div>,
    document.body,
  );
}
