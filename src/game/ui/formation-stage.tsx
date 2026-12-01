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
 * dessinées dessus » ; puis « un peu de dimension, plus travaillé, en gardant le côté épuré ») : tout en voiles clairs et
 * sombres posés sur le fond de la page (il garde sa couleur, quel que soit l'habillage). Au fond, un mur qui s'assombrit
 * vers le haut et, à l'horizon, une lueur de l'élément du clan ennemi ; devant, une estrade de pierre vue en perspective
 * (plus étroite au fond), d'un bord à l'autre, avec son épaisseur et son ombre au sol ; son dessus s'éclaire vers la
 * lumière (en haut à droite), un liseré clair court sur son bord du fond, un filet de la couleur de l'élément sur son bord
 * de devant, un second cadre à peine marqué donne la taille de la pierre. Aucune rayure, aucun rond au sol.
 */
const DAIS = { back: 138, front: 322, thick: 18, inBack: 46, inFront: -12 };
function Ground({ clan }: { clan: Clan }) {
  const el = clanElement(clan);
  const t = TINT[el];
  const p = `fs-${el}`;
  const W = STAGE_W, H = STAGE_H;
  const { back, front, thick, inBack, inFront } = DAIS;
  // le dessus de l'estrade (un trapèze aux coins doux) et son cadre intérieur
  const top = `M${inBack} ${back} H${W - inBack} L${W - inFront} ${front} H${inFront} Z`;
  const inner = `M${inBack + 22} ${back + 14} H${W - inBack - 22} L${W - inFront - 26} ${front - 16} H${inFront + 26} Z`;
  return (
    <svg class="field-ground" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice">
      <defs>
        {/* le mur du fond : plus sombre en haut, plus clair à l'horizon */}
        <linearGradient id={`${p}-wall`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#000000" stop-opacity="0.32" />
          <stop offset="1" stop-color="#ffffff" stop-opacity="0.05" />
        </linearGradient>
        <radialGradient id={`${p}-horizon`} cx="0.5" cy="1" r="0.75">
          <stop offset="0" stop-color={t.accent} stop-opacity="0.34" />
          <stop offset="0.5" stop-color={t.accent} stop-opacity="0.1" />
          <stop offset="1" stop-color={t.accent} stop-opacity="0" />
        </radialGradient>
        {/* le dessus de l'estrade : plus clair au fond et vers la droite (la lumière) */}
        <linearGradient id={`${p}-top`} x1="0.15" y1="0" x2="0.35" y2="1">
          <stop offset="0" stop-color="#ffffff" stop-opacity="0.17" />
          <stop offset="0.55" stop-color="#ffffff" stop-opacity="0.09" />
          <stop offset="1" stop-color="#ffffff" stop-opacity="0.04" />
        </linearGradient>
        <radialGradient id={`${p}-pool`} cx="0.78" cy="0.12" r="0.75">
          <stop offset="0" stop-color="#fff6dc" stop-opacity="0.2" />
          <stop offset="1" stop-color="#fff6dc" stop-opacity="0" />
        </radialGradient>
        <linearGradient id={`${p}-edge`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#ffffff" stop-opacity="0.08" />
          <stop offset="0.7" stop-color="#ffffff" stop-opacity="0.35" />
          <stop offset="1" stop-color="#fffbe6" stop-opacity="0.6" />
        </linearGradient>
        <linearGradient id={`${p}-front`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#000000" stop-opacity="0.38" />
          <stop offset="1" stop-color="#000000" stop-opacity="0.55" />
        </linearGradient>
        <Glow id={`${p}-light`} c="#fff3d6" a={0.26} />
      </defs>
      {/* le mur, sa lueur à l'horizon, la lumière en haut à droite */}
      <rect width={W} height={back + 2} fill={`url(#${p}-wall)`} />
      <rect y={back - 120} width={W} height="122" fill={`url(#${p}-horizon)`} />
      <circle class="bk-breathe" cx="392" cy="8" r="170" fill={`url(#${p}-light)`} />
      {/* l'ombre de l'estrade sur le sol de devant, son épaisseur, son dessus */}
      <rect y={front + thick} width={W} height={H - front - thick} fill="#000000" opacity="0.22" />
      <path d={`M${inFront} ${front} H${W - inFront} V${front + thick} H${inFront} Z`} fill={`url(#${p}-front)`} />
      <path d={top} fill="#000000" opacity="0.12" />
      <path d={top} fill={`url(#${p}-top)`} stroke-linejoin="round" />
      <path d={top} fill={`url(#${p}-pool)`} />
      {/* le cadre intérieur, à peine marqué : la taille de la pierre */}
      <path d={inner} fill="none" stroke="#ffffff" stroke-opacity="0.07" stroke-width="1.6" stroke-linejoin="round" />
      {/* le liseré clair du bord du fond (plus vif vers la lumière), le filet de l'élément sur le bord de devant */}
      <path d={`M${inBack} ${back} H${W - inBack}`} stroke={`url(#${p}-edge)`} stroke-width="2.2" stroke-linecap="round" />
      <path d={`M${inFront} ${front} H${W - inFront}`} stroke={t.accent} stroke-opacity="0.45" stroke-width="1.8" />
      <Motes seed={3} n={4} x0={30} x1={390} y0={30} y1={back + 40} color="#fffbe6" />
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
