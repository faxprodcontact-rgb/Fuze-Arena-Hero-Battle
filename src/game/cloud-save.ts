// Sauvegarde en ligne (28/11/2026) : dès qu'un compte Google ou Apple est lié, la partie est gardée dans Supabase
// (table « saves », une ligne par joueur) et suit le joueur d'un téléphone à l'autre. L'invité, lui, garde sa partie
// sur le téléphone seulement. Mode d'emploi : docs/connexion-comptes.md §4.
//
// - À la connexion et à chaque lancement, on compare la partie du téléphone et celle du compte (`decide`) :
//     pas de partie en ligne                         → on envoie celle du téléphone ;
//     ce téléphone est à jour avec le compte         → on continue, on envoie les changements ;
//     le compte a avancé ailleurs (autre téléphone)  → on prend celle du compte ;
//     nouveau téléphone (partie vide)                → on prend celle du compte ;
//     deux parties différentes (invité déjà avancé)  → on demande au joueur laquelle garder (jamais de fusion).
// - Ensuite, chaque changement part en ligne (au plus un envoi toutes les 10 s, et tout de suite quand le jeu passe
//   à l'arrière-plan). Un envoi ne remplace la ligne que si personne d'autre ne l'a changée (`updated_at`) : si le
//   joueur a joué ailleurs entre-temps, c'est la partie du compte qui revient.
// - Le serveur ne juge pas encore les actions (étape du serveur) : la partie est envoyée telle quelle.
import { AUTH_READY, cloudBackend } from './auth';
import { teamPower } from './state/selectors';
import { getState, replaceState, restore, subscribe } from './state/store';
import type { PlayerState } from './state/types';

/** Une partie en ligne, telle que Supabase la rend. */
export interface CloudRow {
  data: unknown;
  /** Date du dernier envoi (donnée par le serveur) : sert à savoir si quelqu'un d'autre a écrit depuis. */
  updated_at: string;
  campaign_cleared: number;
  power: number;
}

/** Ce qu'on envoie : la partie, et quelques chiffres à part (classements, contrôles). */
export interface CloudWrite {
  data: PlayerState;
  save_version: number;
  campaign_cleared: number;
  power: number;
}

/** La porte vers la table « saves » (auth-supabase.ts ; un faux serveur dans les tests). */
export interface CloudBackend {
  load(playerId: string): Promise<CloudRow | null>;
  /** Envoie la partie. Avec `expect` : seulement si la ligne date toujours de là (sinon null). Rend la nouvelle date. */
  write(playerId: string, row: CloudWrite, expect?: string): Promise<string | null>;
  remove(playerId: string): Promise<void>;
}

/** Le dernier état du compte vu par CE téléphone (pour ce joueur). */
export interface Marker {
  id: string;
  at: string;
}

export type Decision = 'push' | 'pull' | 'ask';
export type CloudStatus = 'off' | 'syncing' | 'ok' | 'error' | 'ask';

/** Ce qu'on montre de chaque partie quand il faut choisir. */
export interface SaveSummary {
  name: string;
  stage: number;
  power: number;
}

export interface CloudChoice {
  local: SaveSummary;
  cloud: SaveSummary;
  keepLocal: () => Promise<void>;
  keepCloud: () => Promise<void>;
}

const MARK_KEY = 'fuze-cloud-sync';
/** Au plus un envoi toutes les 10 s pendant qu'on joue. */
const EVERY = 10_000;
/** Après un échec (hors ligne) : nouvel essai. */
const RETRY = 30_000;

/** Une partie pas encore commencée (premier lancement, nouveau téléphone). */
export function isNewGame(s: PlayerState): boolean {
  return !s.named && s.campaign.cleared === 0 && s.heroes.length === 0;
}

/** Une partie en ligne lisible par cette version du jeu (sinon on fait comme s'il n'y en avait pas). */
function valid(row: CloudRow | null): CloudRow | null {
  const d = row?.data as Partial<PlayerState> | null | undefined;
  return row && d && typeof d === 'object' && d.v === 2 && typeof row.updated_at === 'string' ? row : null;
}

/** Que faire de la partie du téléphone et de celle du compte (voir en haut du fichier). */
export function decide(local: PlayerState, cloud: CloudRow | null, mark: Marker | null): Decision {
  if (!cloud) return 'push';
  if (mark && mark.id === local.auth?.id) return mark.at === cloud.updated_at ? 'push' : 'pull';
  return isNewGame(local) ? 'pull' : 'ask';
}

function summary(s: PlayerState): SaveSummary {
  return { name: s.name, stage: s.campaign.cleared, power: Math.round(teamPower(s)) };
}

function toRow(s: PlayerState): CloudWrite {
  return { data: s, save_version: s.v, campaign_cleared: s.campaign.cleared, power: Math.round(teamPower(s)) };
}

// ---- Le repère de ce téléphone ----

let mark: Marker | null = readMark();

function readMark(): Marker | null {
  try {
    const m = JSON.parse(localStorage.getItem(MARK_KEY) ?? 'null') as Marker | null;
    return m && typeof m.id === 'string' && typeof m.at === 'string' ? m : null;
  } catch {
    return null;
  }
}

function setMark(m: Marker | null): void {
  mark = m;
  try {
    if (m) localStorage.setItem(MARK_KEY, JSON.stringify(m));
    else localStorage.removeItem(MARK_KEY);
  } catch {
    // stockage indisponible : le repère reste en mémoire
  }
}

// ---- L'état montré dans les réglages ----

let status: CloudStatus = 'off';
const statusListeners = new Set<() => void>();

function setStatus(next: CloudStatus): void {
  if (status === next) return;
  status = next;
  for (const l of statusListeners) l();
}

export function cloudStatus(): CloudStatus {
  return status;
}

export function onCloudStatus(listener: () => void): () => void {
  statusListeners.add(listener);
  return () => void statusListeners.delete(listener);
}

// ---- Ce que l'interface branche (main.tsx) ----

interface Ui {
  /** Deux parties différentes : demander laquelle garder. */
  ask: (choice: CloudChoice) => void;
  /** La partie du compte vient de remplacer celle du téléphone. */
  adopted: () => void;
}
let ui: Ui = { ask: () => undefined, adopted: () => undefined };

// ---- Le moteur ----

let backend: CloudBackend | null = null;
/** Le joueur dont la partie a été comparée à celle du compte (rien ne part en ligne avant). */
let readyFor: string | null = null;
let comparing = false;
/** On attend le choix du joueur (deux parties différentes) : rien ne part en ligne. */
let waiting = false;
/** On est en train de poser la partie du compte : ce changement-là n'est pas à renvoyer. */
let applying = false;
let dirty = false;
let busy = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let lastSent = '';
let unsubscribe: (() => void) | undefined;

/** La partie du compte remplace celle du téléphone (le compte lié reste celui de la session). */
function adopt(cloud: CloudRow, id: string): void {
  const auth = getState().auth;
  const next = restore(cloud.data as PlayerState);
  if (auth) next.auth = auth;
  setMark({ id, at: cloud.updated_at });
  applying = true;
  try {
    replaceState(next);
  } finally {
    applying = false;
  }
  lastSent = JSON.stringify(getState());
  dirty = false;
  ui.adopted();
}

/** Envoie la partie. « pulled » : le compte avait avancé ailleurs, sa partie a été reprise à la place. */
export async function push(b: CloudBackend): Promise<'ok' | 'pulled' | 'skip'> {
  const s = getState();
  const id = s.auth?.id;
  if (!id) return 'skip';
  const json = JSON.stringify(s);
  if (json === lastSent && mark?.id === id) return 'skip';
  const row = toRow(JSON.parse(json) as PlayerState);
  let at = await b.write(id, row, mark?.id === id ? mark.at : undefined);
  if (at === null) {
    // la ligne a changé (autre téléphone) ou n'existe plus
    const cloud = valid(await b.load(id));
    if (cloud) {
      adopt(cloud, id);
      return 'pulled';
    }
    at = await b.write(id, row);
  }
  setMark({ id, at: at! });
  lastSent = json;
  return 'ok';
}

/** Compare la partie du téléphone à celle du compte et fait ce qu'il faut (voir `decide`). */
export async function reconcile(b: CloudBackend): Promise<Decision | null> {
  const s = getState();
  const id = s.auth?.id;
  if (!id) return null;
  const cloud = valid(await b.load(id));
  const d = decide(s, cloud, mark);
  if (d === 'pull') adopt(cloud!, id);
  else if (d === 'push') {
    // (un vieux repère d'un autre compte ne doit pas servir de condition à l'envoi)
    if (mark && mark.id !== id) setMark(null);
    if (!cloud) setMark(null);
    await push(b);
  } else {
    waiting = true;
    const done = () => {
      waiting = false;
      readyFor = id;
      setStatus('ok');
    };
    ui.ask({
      local: summary(s),
      cloud: summary(restore(cloud!.data as PlayerState)),
      keepLocal: async () => {
        setMark(null);
        lastSent = '';
        await push(b);
        done();
      },
      keepCloud: async () => {
        done();
        adopt(cloud!, id);
      },
    });
  }
  return d;
}

async function compare(): Promise<void> {
  const id = getState().auth?.id;
  if (!backend || !id || comparing) return;
  comparing = true;
  setStatus('syncing');
  try {
    const d = await reconcile(backend);
    if (d === 'ask') setStatus('ask');
    else {
      readyFor = id;
      setStatus('ok');
    }
  } catch {
    // hors ligne, session perdue : on réessaie plus tard, la partie du téléphone continue
    setStatus('error');
    schedule(RETRY);
  } finally {
    comparing = false;
  }
}

async function flush(): Promise<void> {
  timer = undefined;
  const id = getState().auth?.id;
  if (!backend || !id) return;
  if (readyFor !== id) return void compare();
  if (waiting || busy) return;
  busy = true;
  dirty = false;
  try {
    await push(backend);
    setStatus('ok');
  } catch {
    dirty = true;
    setStatus('error');
  } finally {
    busy = false;
    if (dirty) schedule(status === 'error' ? RETRY : EVERY);
  }
}

function schedule(delay = EVERY): void {
  if (timer === undefined) timer = setTimeout(() => void flush(), delay);
}

function changed(): void {
  if (applying) return;
  const id = getState().auth?.id;
  if (!id) {
    // déconnecté : la partie redevient invitée, plus rien ne part en ligne
    readyFor = null;
    waiting = false;
    setStatus('off');
    return;
  }
  if (readyFor !== id) return void compare();
  if (waiting) return;
  dirty = true;
  schedule();
}

/** Envoie tout de suite ce qui attend (avant de se déconnecter, quand le jeu passe à l'arrière-plan). */
export async function flushCloudSave(): Promise<void> {
  if (timer !== undefined) clearTimeout(timer);
  if (dirty) await flush();
}

/** « Supprimer mon compte » : la partie en ligne est effacée (le compte Google / Apple lui-même n'est pas touché). */
export async function eraseCloudSave(): Promise<void> {
  const id = getState().auth?.id;
  if (!backend || !id) return;
  waiting = true;
  try {
    await backend.remove(id);
  } catch {
    // hors ligne : la partie en ligne reste (elle reviendra à la prochaine connexion à ce compte)
  } finally {
    setMark(null);
    lastSent = '';
    waiting = false;
  }
}

/**
 * À lancer une fois au démarrage du jeu, après le retour de la connexion (main.tsx). Sans connexion branchée
 * (VITE_SUPABASE_URL absent) ou pour un invité : ne fait rien.
 */
export async function startCloudSave(hooks?: Partial<Ui>, withBackend?: CloudBackend): Promise<void> {
  if (backend) return;
  if (hooks) ui = { ...ui, ...hooks };
  const b = withBackend ?? (AUTH_READY ? await cloudBackend() : null);
  if (!b) return;
  backend = b;
  unsubscribe = subscribe(changed);
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') void flushCloudSave();
    });
  }
  await compare();
}

/** Pour les tests : tout remettre à zéro. */
export function resetCloudSaveForTests(): void {
  if (timer !== undefined) clearTimeout(timer);
  timer = undefined;
  unsubscribe?.();
  unsubscribe = undefined;
  backend = null;
  readyFor = null;
  comparing = waiting = applying = dirty = busy = false;
  lastSent = '';
  setMark(null);
  setStatus('off');
  ui = { ask: () => undefined, adopted: () => undefined };
}
