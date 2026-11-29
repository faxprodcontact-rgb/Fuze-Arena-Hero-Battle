// Sauvegarde en ligne (28/11/2026) : dès qu'un compte Google ou Apple est lié, la partie est gardée dans Supabase
// (table « saves », une ligne par joueur) et suit le joueur d'un téléphone à l'autre. L'invité, lui, garde sa partie
// sur le téléphone seulement. Mode d'emploi : docs/connexion-comptes.md §4.
//
// - À la connexion et à chaque lancement, on compare la partie du téléphone et celle du compte (`decide`) :
//     pas de partie en ligne                         → on envoie celle du téléphone ;
//     ce téléphone est à jour avec le compte         → on continue, on envoie les changements ;
//     le compte a avancé ailleurs, rien joué ici     → on prend celle du compte ;
//     le compte a avancé ailleurs ET joué ici        → on demande au joueur laquelle garder (29/11 : avant, le
//                                                       progrès fait ici, hors ligne par exemple, était effacé) ;
//     nouveau téléphone (partie vide)                → on prend celle du compte ;
//     deux parties différentes (invité déjà avancé)  → on demande au joueur laquelle garder (jamais de fusion) ;
//     partie écrite par une version plus récente     → on n'y touche pas, plus rien ne part (« mets le jeu à jour »).
//   « Joué ici » = le progrès (`progressOf` : campagne, invocations, héros, gemmes, tour, objets) a changé depuis le
//   dernier échange avec le compte ; les remises à zéro du jour ne comptent pas.
// - Ensuite, chaque changement part en ligne (au plus un envoi toutes les 10 s, et tout de suite quand le jeu passe
//   à l'arrière-plan). Un envoi ne remplace la ligne que si personne d'autre ne l'a changée (`updated_at`) : si le
//   joueur a joué ailleurs entre-temps, même règle qu'au lancement (reprise, ou question s'il a aussi joué ici).
// - Le serveur ne juge pas encore les actions (étape du serveur) : la partie est envoyée telle quelle.
import { AUTH_READY, cloudBackend, deleteServerAccount } from './auth';
import { fromNewerVersion } from './state/migrate';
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
  /** Le progrès de la partie à ce moment-là (`progressOf`) : sert à savoir si on a joué ici depuis. */
  progress?: string;
}

export type Decision = 'push' | 'pull' | 'ask';
/** `relink` : la session de connexion n'est plus valable, le joueur doit se reconnecter (sinon plus rien ne part). */
export type CloudStatus = 'off' | 'syncing' | 'ok' | 'error' | 'ask' | 'outdated' | 'relink';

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

/**
 * Les chiffres qui disent qu'on a vraiment joué : campagne, invocations, héros (nombre, niveaux, étoiles), gemmes,
 * tour, objets. Pas l'or ni les remises à zéro du jour, qui changent sans que le joueur ait avancé.
 */
export function progressOf(s: PlayerState): string {
  const heroes = s.heroes.reduce((n, h) => n + h.level + h.stars * 1000, 0);
  return JSON.stringify([
    s.campaign.cleared, s.summon?.total ?? 0, s.heroes.length, heroes, s.wallet.gems, s.tower?.floor ?? 0, s.items?.length ?? 0,
  ]);
}

/** Ce téléphone a-t-il avancé depuis son dernier échange avec le compte ? (un vieux repère sans progrès : oui, par prudence) */
function playedHere(local: PlayerState, mark: Marker): boolean {
  return mark.progress !== progressOf(local);
}

/**
 * Que faire de la partie du téléphone et de celle du compte (voir en haut du fichier). `isNew` : la partie était-elle
 * neuve AVANT l'attente du réseau (29/11 : sur un réseau lent, le joueur a le temps de choisir un nom ; la partie n'est
 * plus « neuve », mais il n'a rien joué : c'est toujours celle du compte qu'il faut reprendre).
 */
export function decide(local: PlayerState, cloud: CloudRow | null, mark: Marker | null, isNew = isNewGame(local)): Decision {
  if (!cloud) return 'push';
  if (mark && mark.id === local.auth?.id) {
    if (mark.at === cloud.updated_at) return 'push';
    return playedHere(local, mark) ? 'ask' : 'pull';
  }
  return isNew ? 'pull' : 'ask';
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
    return m && typeof m.id === 'string' && typeof m.at === 'string' && (m.progress === undefined || typeof m.progress === 'string')
      ? m
      : null;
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

// ---- La copie de secours (29/11, demande du propriétaire) ----
// Quand une partie en remplace une autre (celle du compte reprise ici, ou celle du téléphone gardée à la place de celle
// du compte), la partie remplacée est gardée sur ce téléphone (une seule copie, la dernière) : un joueur qui s'est
// trompé peut la reprendre depuis les réglages. Effacée avec « Supprimer mon compte ».

const BACKUP_KEY = 'fuze-backup';
interface Backup {
  at: number;
  data: PlayerState;
}
let backupMem: Backup | null = null;

function keepBackup(data: PlayerState): void {
  backupMem = { at: Date.now(), data: JSON.parse(JSON.stringify(data)) as PlayerState };
  try {
    localStorage.setItem(BACKUP_KEY, JSON.stringify(backupMem));
  } catch {
    // stockage indisponible ou plein : la copie reste en mémoire pour cette session
  }
}

function readBackup(): Backup | null {
  if (backupMem) return backupMem;
  try {
    const b = JSON.parse(localStorage.getItem(BACKUP_KEY) ?? 'null') as Backup | null;
    return b && typeof b.at === 'number' && b.data && typeof b.data === 'object' ? b : null;
  } catch {
    return null;
  }
}

/** La copie de secours, s'il y en a une : ce qu'on en montre (nom, niveau, puissance) et sa date. */
export function backupInfo(): (SaveSummary & { at: number }) | null {
  const b = readBackup();
  if (!b) return null;
  try {
    return { ...summary(restore(structuredClone(b.data))), at: b.at };
  } catch {
    return null;
  }
}

/** Reprendre la copie de secours ; la partie actuelle devient à son tour la copie (on peut revenir en arrière). */
export function restoreBackup(): boolean {
  const b = readBackup();
  if (!b) return false;
  const current = getState();
  const next = restore(structuredClone(b.data));
  if (current.auth) next.auth = current.auth;
  keepBackup(current);
  replaceState(next);
  return true;
}

export function clearBackup(): void {
  backupMem = null;
  try {
    localStorage.removeItem(BACKUP_KEY);
  } catch {
    // rien à faire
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
/** La partie du compte vient d'une version plus récente du jeu : on n'y touche plus (jusqu'à la mise à jour). */
let outdated = false;
/** Session perdue : la connexion (champ `auth.at`) au moment où on l'a vu ; un nouveau `at` = le joueur s'est reconnecté. */
let relinkAt: number | undefined;
/** Les comptes dont la partie en ligne vient d'être supprimée : plus rien ne doit la recréer (un envoi en route). */
const erased = new Set<string>();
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
  // la partie du téléphone, remplacée : gardée de côté (sauf une partie neuve, il n'y a rien à garder)
  if (!isNewGame(getState())) keepBackup(getState());
  const next = restore(cloud.data as PlayerState);
  if (auth) next.auth = auth;
  setMark({ id, at: cloud.updated_at, progress: progressOf(next) });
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

/** La partie du compte vient d'une version plus récente du jeu : on arrête tout échange (rien n'est repris ni écrasé). */
function stopOutdated(): 'outdated' {
  outdated = true;
  setStatus('outdated');
  return 'outdated';
}

/** Deux parties qui ont toutes deux avancé : le joueur choisit laquelle garder (rien ne part en ligne en attendant). */
function askChoice(b: CloudBackend, s: PlayerState, cloud: CloudRow, id: string): void {
  waiting = true;
  setStatus('ask');
  const done = () => {
    waiting = false;
    readyFor = id;
    setStatus('ok');
  };
  ui.ask({
    local: summary(s),
    cloud: summary(restore(cloud.data as PlayerState)),
    keepLocal: async () => {
      // la partie du compte va être écrasée : gardée de côté
      keepBackup(cloud.data as PlayerState);
      setMark(null);
      lastSent = '';
      await push(b);
      done();
    },
    keepCloud: async () => {
      done();
      adopt(cloud, id);
    },
  });
}

/**
 * Envoie la partie. Si le compte a avancé ailleurs entre-temps : « pulled » = sa partie a été reprise (rien joué
 * ici), « asked » = le joueur doit choisir (joué des deux côtés), « outdated » = version plus récente, on n'y touche pas.
 */
export async function push(b: CloudBackend): Promise<'ok' | 'pulled' | 'asked' | 'outdated' | 'skip'> {
  const s = getState();
  const id = s.auth?.id;
  if (!id || outdated || erased.has(id)) return 'skip';
  const json = JSON.stringify(s);
  if (json === lastSent && mark?.id === id) return 'skip';
  const row = toRow(JSON.parse(json) as PlayerState);
  let at = await b.write(id, row, mark?.id === id ? mark.at : undefined);
  if (at === null) {
    // la ligne a changé (autre téléphone) ou n'existe plus ; supprimée entre-temps (compte supprimé) : on n'y touche plus
    if (erased.has(id)) return 'skip';
    const raw = await b.load(id);
    if (fromNewerVersion(raw?.data)) return stopOutdated();
    const cloud = valid(raw);
    if (cloud) {
      if (mark?.id === id && !playedHere(s, mark)) {
        adopt(cloud, id);
        return 'pulled';
      }
      askChoice(b, s, cloud, id);
      return 'asked';
    }
    at = await b.write(id, row);
  }
  setMark({ id, at: at!, progress: progressOf(row.data) });
  lastSent = json;
  return 'ok';
}

/** Compare la partie du téléphone à celle du compte et fait ce qu'il faut (voir `decide`). */
export async function reconcile(b: CloudBackend): Promise<Decision | 'outdated' | null> {
  const s = getState();
  const id = s.auth?.id;
  if (!id) return null;
  const isNew = isNewGame(s);
  const raw = await b.load(id);
  if (fromNewerVersion(raw?.data)) return stopOutdated();
  const cloud = valid(raw);
  const d = decide(s, cloud, mark, isNew);
  if (d === 'pull') adopt(cloud!, id);
  else if (d === 'push') {
    // (un vieux repère d'un autre compte ne doit pas servir de condition à l'envoi)
    if (mark && mark.id !== id) setMark(null);
    if (!cloud) setMark(null);
    await push(b);
  } else askChoice(b, s, cloud!, id);
  return d;
}

async function compare(): Promise<void> {
  const id = getState().auth?.id;
  if (!backend || !id || comparing || waiting || outdated) return;
  comparing = true;
  setStatus('syncing');
  try {
    const d = await reconcile(backend);
    if (d === 'ask') setStatus('ask');
    else if (d !== 'outdated') {
      readyFor = id;
      setStatus('ok');
    }
  } catch (e) {
    if (e instanceof Error && e.message === 'no-session') {
      // (29/11) la session n'est plus valable : réessayer ne servirait à rien, le joueur doit se reconnecter
      relinkAt = getState().auth?.at;
      setStatus('relink');
    } else {
      // hors ligne : on réessaie plus tard, la partie du téléphone continue
      setStatus('error');
      schedule(RETRY);
    }
  } finally {
    comparing = false;
  }
}

async function flush(): Promise<void> {
  timer = undefined;
  const id = getState().auth?.id;
  if (!backend || !id || waiting || outdated) return;
  if (readyFor !== id) return void compare();
  if (busy) return;
  busy = true;
  dirty = false;
  try {
    const r = await push(backend);
    if (r !== 'asked' && r !== 'outdated') setStatus('ok');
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
  // en attente du choix du joueur, ou version plus récente en ligne : rien ne se compare ni ne part
  if (waiting || outdated) return;
  // session perdue : on attend que le joueur se reconnecte (nouvelle connexion = nouveau `auth.at`)
  if (status === 'relink') {
    if (getState().auth?.at === relinkAt) return;
    relinkAt = undefined;
    readyFor = null;
  }
  if (readyFor !== id) return void compare();
  dirty = true;
  schedule();
}

/** Envoie tout de suite ce qui attend (avant de se déconnecter, quand le jeu passe à l'arrière-plan). */
export async function flushCloudSave(): Promise<void> {
  if (timer !== undefined) {
    clearTimeout(timer);
    // (29/11) sans cette ligne, `schedule` croyait un envoi encore prévu et n'en prévoyait plus aucun
    timer = undefined;
  }
  if (dirty) await flush();
}

/**
 * « Supprimer mon compte » : la partie en ligne est effacée (le compte Google / Apple lui-même n'est pas touché).
 * Rend false si elle n'a pas pu l'être (hors ligne) : la suppression est alors refusée, rien n'est effacé (29/11 :
 * avant, le téléphone était remis à zéro et la partie en ligne revenait à la connexion suivante).
 */
/**
 * « Supprimer mon compte » (29/11, exigé par Apple) : d'abord la suppression complète sur le serveur (fonction
 * `delete-account` : partie, profil, compte de connexion, jeton Apple révoqué). Tant que cette fonction n'est pas
 * installée sur le serveur, on efface au moins la partie en ligne (comme avant). Faux : pas de réseau, rien n'est effacé.
 */
export async function eraseAccountOnline(): Promise<boolean> {
  const id = getState().auth?.id;
  if (!backend || !id) return true;
  waiting = true;
  let r: 'deleted' | 'unavailable' | 'error';
  try {
    r = await deleteServerAccount();
  } finally {
    waiting = false;
  }
  if (r === 'error') return false;
  if (r === 'unavailable') return eraseCloudSave();
  erased.add(id);
  setMark(null);
  lastSent = '';
  return true;
}

export async function eraseCloudSave(): Promise<boolean> {
  const id = getState().auth?.id;
  if (!backend || !id) return true;
  waiting = true;
  try {
    await backend.remove(id);
    erased.add(id);
    setMark(null);
    lastSent = '';
    return true;
  } catch {
    return false;
  } finally {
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

/** Pour les tests : tout remettre à zéro (`keepMark` : comme une relance du jeu, le repère reste sur le téléphone). */
export function resetCloudSaveForTests(opts: { keepMark?: boolean } = {}): void {
  if (timer !== undefined) clearTimeout(timer);
  timer = undefined;
  unsubscribe?.();
  unsubscribe = undefined;
  backend = null;
  readyFor = null;
  comparing = waiting = applying = dirty = busy = outdated = false;
  relinkAt = undefined;
  erased.clear();
  backupMem = null;
  lastSent = '';
  if (!opts.keepMark) setMark(null);
  setStatus('off');
  ui = { ask: () => undefined, adopted: () => undefined };
}
