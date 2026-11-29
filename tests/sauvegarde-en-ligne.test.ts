// Sauvegarde en ligne (cloud-save.ts) : la partie d'un compte lié part dans Supabase et revient sur un autre téléphone.
// Le serveur est remplacé par un faux (une ligne en mémoire, avec sa date, comme la table « saves »).
import { beforeEach, describe, expect, it } from 'vitest';
import {
  cloudStatus, decide, eraseCloudSave, isNewGame, progressOf, push, reconcile, resetCloudSaveForTests, startCloudSave,
  type CloudBackend, type CloudChoice, type CloudRow,
} from '../src/game/cloud-save';
import { linkAuth, unlinkAuth } from '../src/game/state/actions';
import { fresh, getState, replaceState, update } from '../src/game/state/store';
import type { PlayerState } from '../src/game/state/types';

function fakeServer() {
  let row: CloudRow | null = null;
  let clock = 0;
  const stamp = () => `2026-11-28T18:00:${String(++clock).padStart(2, '0')}+00:00`;
  const backend: CloudBackend = {
    load: async () => (row ? structuredClone(row) : null),
    write: async (_id, w, expect) => {
      if (expect !== undefined && (!row || row.updated_at !== expect)) return null;
      row = { data: structuredClone(w.data), updated_at: stamp(), campaign_cleared: w.campaign_cleared, power: w.power };
      return row.updated_at;
    },
    remove: async () => void (row = null),
  };
  return {
    backend,
    get row() { return row; },
    /** Un autre téléphone a joué : la partie du compte change sans passer par ce téléphone. */
    playElsewhere(change: (s: PlayerState) => void) {
      const data = structuredClone(row!.data) as PlayerState;
      change(data);
      row = { ...row!, data, updated_at: stamp() };
    },
  };
}

/** Une partie commencée sur ce téléphone. */
function started(name: string, gold: number): PlayerState {
  const s = fresh();
  s.name = name; s.named = true; s.wallet.gold = gold; s.campaign.cleared = 3;
  return s;
}

const USER = { provider: 'google' as const, id: 'u-1', email: 'a@b.c' };

describe('sauvegarde en ligne', () => {
  beforeEach(() => {
    resetCloudSaveForTests();
    replaceState(fresh());
  });

  it('une partie neuve se reconnaît', () => {
    expect(isNewGame(fresh())).toBe(true);
    expect(isNewGame(started('Ana', 10))).toBe(false);
  });

  it('décision : envoyer, reprendre ou demander', () => {
    const local = { ...started('Ana', 10), auth: { ...USER, at: 1 } };
    const cloud: CloudRow = { data: started('Ana', 99), updated_at: 't2', campaign_cleared: 3, power: 0 };
    expect(decide(local, null, null)).toBe('push');
    expect(decide(local, cloud, { id: 'u-1', at: 't2' })).toBe('push');
    // le compte a avancé ailleurs : reprise si rien n'a été joué ici depuis, sinon question (29/11)
    expect(decide(local, cloud, { id: 'u-1', at: 't1', progress: progressOf(local) })).toBe('pull');
    expect(decide(local, cloud, { id: 'u-1', at: 't1', progress: progressOf({ ...local, campaign: { ...local.campaign, cleared: 1 } }) })).toBe('ask');
    // vieux repère (avant le 29/11), sans progrès connu : on demande par prudence
    expect(decide(local, cloud, { id: 'u-1', at: 't1' })).toBe('ask');
    expect(decide(local, cloud, null)).toBe('ask');
    expect(decide(local, cloud, { id: 'autre', at: 't2' })).toBe('ask');
    expect(decide({ ...fresh(), auth: { ...USER, at: 1 } }, cloud, null)).toBe('pull');
  });

  it('premier compte lié : la partie du téléphone part en ligne, puis les changements suivent', async () => {
    const server = fakeServer();
    replaceState(started('Ana', 500));
    linkAuth(USER);
    expect(await reconcile(server.backend)).toBe('push');
    expect((server.row!.data as PlayerState).wallet.gold).toBe(500);
    expect(server.row!.campaign_cleared).toBe(3);
    update((s) => void (s.wallet.gold = 750));
    expect(await push(server.backend)).toBe('ok');
    expect((server.row!.data as PlayerState).wallet.gold).toBe(750);
    // rien de neuf : pas d'envoi
    expect(await push(server.backend)).toBe('skip');
  });

  it('nouveau téléphone : la partie du compte est reprise', async () => {
    const server = fakeServer();
    replaceState(started('Ana', 500));
    linkAuth(USER);
    await reconcile(server.backend);
    // un autre téléphone, tout neuf, se connecte au même compte
    resetCloudSaveForTests();
    replaceState(fresh());
    linkAuth(USER);
    expect(await reconcile(server.backend)).toBe('pull');
    expect(getState().name).toBe('Ana');
    expect(getState().wallet.gold).toBe(500);
    expect(getState().auth?.id).toBe('u-1');
  });

  it('le compte a avancé ailleurs : sa partie revient, rien n’est écrasé', async () => {
    const server = fakeServer();
    replaceState(started('Ana', 500));
    linkAuth(USER);
    await reconcile(server.backend);
    server.playElsewhere((s) => void (s.wallet.gold = 9000));
    update((s) => void (s.wallet.gold = 510));
    expect(await push(server.backend)).toBe('pulled');
    expect(getState().wallet.gold).toBe(9000);
    expect((server.row!.data as PlayerState).wallet.gold).toBe(9000);
    // au lancement suivant aussi
    server.playElsewhere((s) => void (s.wallet.gold = 9500));
    expect(await reconcile(server.backend)).toBe('pull');
    expect(getState().wallet.gold).toBe(9500);
  });

  it('invité déjà avancé + compte qui a déjà une partie : le joueur choisit', async () => {
    const server = fakeServer();
    replaceState(started('Ana', 500));
    linkAuth(USER);
    await reconcile(server.backend);
    resetCloudSaveForTests();
    replaceState(started('Bob', 42));
    linkAuth(USER);
    let asked: CloudChoice | undefined;
    await startCloudSave({ ask: (c) => void (asked = c) }, server.backend);
    expect(cloudStatus()).toBe('ask');
    expect(asked!.local.name).toBe('Bob');
    expect(asked!.cloud.name).toBe('Ana');
    // tant que le joueur n'a pas choisi, rien ne part en ligne
    const before = server.row!.updated_at;
    update((s) => void (s.wallet.gold += 1));
    expect(server.row!.updated_at).toBe(before);
    await asked!.keepLocal();
    expect(cloudStatus()).toBe('ok');
    expect(getState().name).toBe('Bob');
    expect((server.row!.data as PlayerState).name).toBe('Bob');
  });

  it('garder la partie du compte : celle du téléphone est remplacée', async () => {
    const server = fakeServer();
    replaceState(started('Ana', 500));
    linkAuth(USER);
    await reconcile(server.backend);
    resetCloudSaveForTests();
    replaceState(started('Bob', 42));
    linkAuth(USER);
    let asked: CloudChoice | undefined;
    await startCloudSave({ ask: (c) => void (asked = c) }, server.backend);
    await asked!.keepCloud();
    expect(getState().name).toBe('Ana');
    expect(getState().wallet.gold).toBe(500);
    expect((server.row!.data as PlayerState).name).toBe('Ana');
  });

  it('invité : rien ne part ; supprimer le compte efface la partie en ligne', async () => {
    const server = fakeServer();
    replaceState(started('Ana', 500));
    await startCloudSave({}, server.backend);
    expect(server.row).toBeNull();
    expect(cloudStatus()).toBe('off');
    linkAuth(USER);
    await reconcile(server.backend);
    expect(server.row).not.toBeNull();
    await eraseCloudSave();
    expect(server.row).toBeNull();
    unlinkAuth();
    expect(cloudStatus()).toBe('off');
  });
});
