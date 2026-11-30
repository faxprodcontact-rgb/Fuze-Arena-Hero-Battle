// Le plateau du choix de la section (style moderne, 26/11/2026) : un terrain d'entraînement dessiné pour la formation
// (ce n'est plus le décor du combat). Vu d'un peu au-dessus : au fond un ciel teinté par l'élément du clan ennemi, une
// crête lointaine où se dressent des châteaux (petits, voilés par la distance, toits et fanions de la couleur de
// l'élément), des collines, une haie ronde ; devant, une grande dalle de pierre lavande, plate, d'un bord à l'autre, calme
// sous les cinq postes. Une seule lumière, en haut à droite.
// La formation est posée dessus en dalles lisses : deux postes à l'arrière, le chef au centre, deux à l'avant, et trois
// chevrons du côté des ennemis. Chaque poste a sa dalle (`Plate`) : une tuile de verre clair aux coins arrondis (jamais un
// rond au sol), cerclée de la couleur de l'élément du héros, d'or pour le chef ; vide, elle appelle un héros.
import { Component } from 'preact';
import { useState } from 'preact/hooks';
import type { Element } from '../../core/types';
import type { Slot } from '../../core/battle/types';
import { clanElement, type Clan } from '../look';
import { Glow, Motes } from './backdrop-kit';
import './sections/backdrops.css';
import { retintSvg } from './theme';

export const STAGE_W = 420, STAGE_H = 360;
/** Le point où chaque héros pose les pieds (le centre de sa dalle). */
export const STAGE_POS: Record<Slot, [number, number]> = { 3: [100, 180], 4: [100, 292], 2: [210, 236], 0: [320, 180], 1: [320, 292] };

/** Les teintes du terrain selon l'élément du clan ennemi : ciel (haut, horizon), couleur des toits et des fanions. */
const TINT: Record<Element, { sky: [string, string]; accent: string; flag: string }> = {
  fire: { sky: ['#5b3db4', '#ffb08a'], accent: '#ff6b5e', flag: '#ffc22e' },
  water: { sky: ['#3466d8', '#a6dcff'], accent: '#2f8cff', flag: '#5ce1ff' },
  wind: { sky: ['#3a7fd8', '#bff2dc'], accent: '#3fcf8e', flag: '#fff6cf' },
  earth: { sky: ['#6b4fc4', '#ffd59a'], accent: '#ffae1f', flag: '#ff6b5e' },
};

/**
 * Le fond SOBRE (30/11, demande du propriétaire : « un fond sobre dans la couleur du fond, avec de belles places
 * dessinées dessus », à la place du terrain au ciel et aux collines) : presque transparent, il laisse voir le fond de la
 * page ; seulement une estrade à peine plus claire sous les cinq postes, ses bords qui se fondent, une lumière douce en
 * haut à droite teintée par l'élément du clan ennemi, et quelques poussières lentes. Aucune ligne, aucun motif.
 */
function Ground({ clan }: { clan: Clan }) {
  const el = clanElement(clan);
  const t = TINT[el];
  const p = `fs-${el}`;
  const W = STAGE_W, H = STAGE_H;
  return (
    <svg class="field-ground" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice">
      <defs>
        {/* l'estrade : un grand dessus clair au centre, qui se fond vers les bords */}
        <radialGradient id={`${p}-dais`} cx="0.5" cy="0.62" r="0.62">
          <stop offset="0" stop-color="#ffffff" stop-opacity="0.11" />
          <stop offset="0.55" stop-color="#ffffff" stop-opacity="0.06" />
          <stop offset="1" stop-color="#ffffff" stop-opacity="0" />
        </radialGradient>
        <Glow id={`${p}-light`} c={t.sky[1]} a={0.32} />
        <Glow id={`${p}-foe`} c={t.accent} a={0.16} />
      </defs>
      <rect width={W} height={H} fill={`url(#${p}-dais)`} />
      {/* la lumière (en haut à droite) et, du côté des ennemis, un reflet de leur élément */}
      <circle class="bk-breathe" cx="384" cy="18" r="150" fill={`url(#${p}-light)`} />
      <ellipse cx="420" cy="236" rx="90" ry="120" fill={`url(#${p}-foe)`} />
      <Motes seed={3} n={4} x0={30} x1={390} y0={40} y1={300} color="#fffbe6" />
    </svg>
  );
}

/** Dessiné une fois par clan : l'application se redessine chaque seconde, le terrain n'a pas à suivre. */
class Frozen extends Component<{ clan: Clan }> {
  shouldComponentUpdate(next: { clan: Clan }) { return next.clan !== this.props.clan; }
  // l'essai « pierre » (?theme=pierre) : la dalle lavande devient basalte (le ciel garde la couleur de l'élément)
  componentDidMount() { retintSvg(this.base as SVGElement, 'all'); }
  componentDidUpdate() { retintSvg(this.base as SVGElement, 'all'); }
  render({ clan }: { clan: Clan }) { return <Ground clan={clan} />; }
}

/** Le terrain de la formation et les chevrons vers les ennemis. */
export function FormationStage({ clan }: { clan: Clan }) {
  return (
    <div class="field-bg field-fresh" aria-hidden="true">
      <Frozen clan={clan} />
      <svg class="field-arrows" viewBox={`0 0 ${STAGE_W} ${STAGE_H}`} preserveAspectRatio="xMidYMid slice">
        {[0, 1, 2].map((i) => (
          <path class="fd-chevron" style={{ animationDelay: `${i * 0.25}s` }} d={`M${368 + i * 11} 224 L${378 + i * 11} 236 L${368 + i * 11} 248`}
            fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
        ))}
      </svg>
    </div>
  );
}

let plates = 0;

/**
 * La place d'un poste (redessinée le 30/11 sur le fond sobre) : un socle de pierre sombre aux coins arrondis, vu en
 * perspective, posé au sol (jamais un rond) ; son dessus garde une lueur de la couleur de l'élément du héros (d'or pour
 * le chef), un liseré de cette couleur et un reflet de la lumière en haut à droite. Vide : un dessus voilé, un liseré en
 * pointillés et un « + » qui appelle un héros.
 */
export function Plate({ leader, empty, color }: { leader: boolean; empty: boolean; color?: string }) {
  const [id] = useState(() => `pl${++plates}`);
  const ring = empty ? (leader ? '#ffd65c' : '#ffffff') : leader ? '#ffc22e' : (color ?? '#c8c2ec');
  return (
    <svg class="field-plate" viewBox="0 0 120 52" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-side`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color={leader ? '#7a4a10' : '#3c3556'} />
          <stop offset="1" stop-color={leader ? '#3f2206' : '#1d182d'} />
        </linearGradient>
        <linearGradient id={`${id}-top`} x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stop-color={leader ? '#6b5326' : '#5b5378'} />
          <stop offset="1" stop-color={leader ? '#3d2c12' : '#353049'} />
        </linearGradient>
        <radialGradient id={`${id}-glow`} cx="0.5" cy="0.55" r="0.6">
          <stop offset="0" stop-color={ring} stop-opacity={empty ? 0.1 : 0.55} />
          <stop offset="1" stop-color={ring} stop-opacity="0" />
        </radialGradient>
      </defs>
      {/* l'ombre douce au sol, l'épaisseur du socle, son dessus */}
      <rect x="5" y="18" width="110" height="33" rx="16" fill="#05030d" opacity="0.45" />
      <rect x="8" y="15" width="104" height="31" rx="14" fill={`url(#${id}-side)`} opacity={empty ? 0.6 : 1} />
      <rect x="8" y="8" width="104" height="31" rx="14" fill={`url(#${id}-top)`} opacity={empty ? 0.55 : 1} />
      <rect x="8" y="8" width="104" height="31" rx="14" fill={`url(#${id}-glow)`} />
      {/* le liseré, et le reflet de la lumière sur le bord du haut, à droite */}
      <rect x="9.5" y="9.5" width="101" height="28" rx="12.5" fill="none" stroke={ring} stroke-width={leader ? 3 : 2.4}
        stroke-dasharray={empty ? '7 6' : undefined} opacity={empty ? 0.8 : 0.95} />
      {!empty && <path d="M66 11.2 H97 Q107.5 11.2 108.6 20" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" opacity="0.55" />}
      {empty && <path class="fd-plus" d="M60 16 V32 M52 24 H68" stroke={ring} stroke-width="3.6" stroke-linecap="round" />}
    </svg>
  );
}
