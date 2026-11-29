// Sauvegarde en ligne : les cas difficiles relevés par la relecture du 29/11/2026 (hors ligne, deux appareils,
// relance, version plus récente du jeu). Règle : on ne perd jamais du progrès sans le demander au joueur.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  backupInfo, cloudStatus, eraseCloudSave, flushCloudSave, push, reconcile, resetCloudSaveForTests, restoreBackup, startCloudSave,
  type CloudBackend, type CloudChoice, type CloudRow,
} from '../src/game/cloud-save';
import { linkAuth } from '../src/game/state/actions';
import { fresh, getState, replaceState, update } from '../src/game/state/store';
import type { PlayerState } from '../src/game/state/types';

function fakeServer() {
  let row: CloudRow | null = null;
  let clock = 0;
  let loads = 0;
  let offline = false;
  const stamp = () => `2026-11-29T18:00:${String(++clock).padStart(2, '0')}+00:00`;
  const net = () => {
    if (offline) throw new TypeError('Failed to fetch');
  };
  const backend: CloudBackend = {
    load: async () => {
      net();
      loads++;
      return row ? structuredClone(row) : null;
    },
    write: async (_id, w, expect) => {
      net();
      if (expect !== undefined && (!row || row.updated_at !== expect)) return null;
      row = { data: structuredClone(w.data), updated_at: stamp(), campaign_cleared: w.campaign_cleared, power: w.power };
      return row.updated_at;
    },
    remove: async () => {
      net();
      row = null;
    },
  };
  return {
    backend,
    get row() { return row; },
    get loads() { return loads; },
    set offline(v: boolean) { offline = v; },
    /** Un autre appareil a joué : la partie du compte change sans passer par ce téléphone. */
    playElsewhere(change: (s: PlayerState) => void) {
      const data = structuredClone(row!.data) as PlayerState;
      change(data);
      row = { ...row!, data, updated_at: stamp() };
    },
    /** Une ligne posée telle quelle (par exemple écrite par une version plus récente du jeu). */
    put(data: unknown) {
      row = { data, updated_at: stamp(), campaign_cleared: 0, power: 0 };
    },
  };
}

function started(name: string, gold: number): PlayerState {
  const s = fresh();
  s.name = name; s.named = true; s.wallet.gold = gold; s.campaign.cleared = 3;
  return s;
}

const USER = { provider: 'google' as const, id: 'u-1', email: 'a@b.c' };
const cloudData = (server: ReturnType<typeof fakeServer>) => server.row!.data as PlayerState;

describe('sauvegarde en ligne : conflits', () => {
  beforeEach(() => {
    resetCloudSaveForTests();
    replaceState(fresh());
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('progrès pas encore envoyé + compte changé ailleurs : on demande, rien n’est effacé', async () => {
    const server = fakeServer();
    replaceState(started('Ana', 500));
    linkAuth(USER);
    let asked: CloudChoice | undefined;
    await startCloudSave({ ask: (c) => void (asked = c) }, server.backend);
    server.playElsewhere((s) => void (s.wallet.gems = 77));
    update((s) => void (s.campaign.cleared = 23));
    expect(await push(server.backend)).toBe('asked');
    expect(asked).toBeDefined();
    expect(asked!.local.stage).toBe(23);
    expect(getState().campaign.cleared).toBe(23);
    expect(cloudData(server).wallet.gems).toBe(77);
    expect(cloudStatus()).toBe('ask');
  });

  it('rien joué sur ce téléphone + compte changé ailleurs : la partie du compte revient sans question', async () => {
    const server = fakeServer();
    replaceState(started('Ana', 500));
    linkAuth(USER);
    await reconcile(server.backend);
    server.playElsewhere((s) => void (s.campaign.cleared = 40));
    // une remise à zéro du jour (pas du progrès) ne doit pas faire poser la question
    update((s) => void (s.daily.day = 'autre-jour'));
    expect(await push(server.backend)).toBe('pulled');
    expect(getState().campaign.cleared).toBe(40);
  });

  it('relance après avoir joué hors ligne, compte changé ailleurs : on demande', async () => {
    const server = fakeServer();
    replaceState(started('Ana', 500));
    linkAuth(USER);
    await reconcile(server.backend);
    update((s) => void (s.campaign.cleared = 23)); // joué hors ligne, jamais envoyé
    server.playElsewhere((s) => void (s.wallet.gems = 77));
    resetCloudSaveForTests({ keepMark: true }); // le jeu est relancé (le repère reste sur le téléphone)
    expect(await reconcile(server.backend)).toBe('ask');
    expect(getState().campaign.cleared).toBe(23);
  });

  it('relance sans rien avoir joué, compte changé ailleurs : on reprend le compte', async () => {
    const server = fakeServer();
    replaceState(started('Ana', 500));
    linkAuth(USER);
    await reconcile(server.backend);
    server.playElsewhere((s) => void (s.campaign.cleared = 40));
    resetCloudSaveForTests({ keepMark: true });
    expect(await reconcile(server.backend)).toBe('pull');
    expect(getState().campaign.cleared).toBe(40);
  });

  it('pendant le choix, jouer ne relance ni lecture ni nouvelle fenêtre', async () => {
    const server = fakeServer();
    replaceState(started('Ana', 500));
    linkAuth(USER);
    await reconcile(server.backend);
    resetCloudSaveForTests();
    replaceState(started('Bob', 42));
    linkAuth(USER);
    let asks = 0;
    await startCloudSave({ ask: () => void asks++ }, server.backend);
    expect(asks).toBe(1);
    const loads = server.loads;
    update((s) => void (s.wallet.gold += 1));
    update((s) => void (s.wallet.gold += 1));
    await new Promise((r) => setTimeout(r, 0));
    expect(asks).toBe(1);
    expect(server.loads).toBe(loads);
  });

  it('lancement hors ligne puis arrière-plan : les envois reprennent ensuite', async () => {
    vi.useFakeTimers();
    const server = fakeServer();
    replaceState(started('Ana', 500));
    linkAuth(USER);
    server.offline = true;
    await startCloudSave({}, server.backend);
    expect(cloudStatus()).toBe('error');
    await flushCloudSave(); // le jeu passe à l'arrière-plan
    server.offline = false;
    update((s) => void (s.wallet.gold = 600)); // retour : la comparaison se fait
    await vi.advanceTimersByTimeAsync(0);
    expect(cloudData(server).wallet.gold).toBe(600);
    update((s) => void (s.wallet.gold = 700));
    await vi.advanceTimersByTimeAsync(15_000);
    expect(cloudData(server).wallet.gold).toBe(700);
  });
});

describe('sauvegarde en ligne : nouveau téléphone, session, suppression', () => {
  beforeEach(() => {
    resetCloudSaveForTests();
    replaceState(fresh());
  });

  it('nouveau téléphone sur réseau lent : même si le joueur choisit un nom pendant la lecture, le compte est repris', async () => {
    const server = fakeServer();
    replaceState(started('Ana', 500));
    linkAuth(USER);
    await reconcile(server.backend);
    resetCloudSaveForTests();
    replaceState(fresh()); // un autre téléphone, tout neuf
    linkAuth(USER);
    const slow: CloudBackend = {
      ...server.backend,
      load: async (id) => {
        // pendant l'attente du réseau, le joueur a déjà touché OK sur l'écran du nom
        update((s) => { s.named = true; s.name = 'Zed'; });
        return server.backend.load(id);
      },
    };
    expect(await reconcile(slow)).toBe('pull');
    expect(getState().name).toBe('Ana');
  });

  it('session de connexion perdue : on demande de se reconnecter au lieu d’attendre pour toujours', async () => {
    const server = fakeServer();
    replaceState(started('Ana', 500));
    linkAuth(USER);
    const lost: CloudBackend = { ...server.backend, load: async () => { throw new Error('no-session'); } };
    await startCloudSave({}, lost);
    expect(cloudStatus()).toBe('relink');
  });

  it('supprimer son compte sans réseau : refusé, rien n’est effacé', async () => {
    const server = fakeServer();
    replaceState(started('Ana', 500));
    linkAuth(USER);
    await startCloudSave({}, server.backend);
    server.offline = true;
    expect(await eraseCloudSave()).toBe(false);
    server.offline = false;
    expect(server.row).not.toBeNull();
  });

  it('un envoi encore en route ne recrée pas la partie après la suppression du compte', async () => {
    const server = fakeServer();
    replaceState(started('Ana', 500));
    linkAuth(USER);
    await reconcile(server.backend);
    let release: () => void = () => undefined;
    const late: CloudBackend = {
      ...server.backend,
      write: (id, w, expect) => new Promise((ok) => { release = () => void server.backend.write(id, w, expect).then(ok); }),
    };
    await startCloudSave({}, late);
    update((s) => void (s.wallet.gold = 600));
    const sending = push(late); // l'envoi part… et tarde
    expect(await eraseCloudSave()).toBe(true);
    expect(server.row).toBeNull();
    release(); // il arrive après la suppression
    await sending;
    await new Promise((r) => setTimeout(r, 0));
    expect(server.row).toBeNull();
  });
});

describe('sauvegarde en ligne : copie de secours', () => {
  beforeEach(() => {
    resetCloudSaveForTests();
    replaceState(fresh());
  });

  it('la partie du téléphone remplacée par celle du compte est gardée de côté, et se reprend', async () => {
    const server = fakeServer();
    replaceState(started('Ana', 500));
    linkAuth(USER);
    await reconcile(server.backend);
    server.playElsewhere((s) => void (s.campaign.cleared = 40));
    expect(await reconcile(server.backend)).toBe('pull');
    expect(getState().campaign.cleared).toBe(40);
    const copy = backupInfo();
    expect(copy?.stage).toBe(3);
    expect(restoreBackup()).toBe(true);
    expect(getState().campaign.cleared).toBe(3);
    expect(getState().auth?.id).toBe('u-1');
  });

  it('garder la partie du téléphone : celle du compte, écrasée, est gardée de côté', async () => {
    const server = fakeServer();
    replaceState(started('Ana', 500));
    linkAuth(USER);
    await reconcile(server.backend);
    resetCloudSaveForTests();
    replaceState(started('Bob', 42));
    linkAuth(USER);
    let asked: CloudChoice | undefined;
    await startCloudSave({ ask: (c) => void (asked = c) }, server.backend);
    await asked!.keepLocal();
    expect(backupInfo()?.name).toBe('Ana');
  });
});

describe('sauvegarde en ligne : partie écrite par une version plus récente du jeu', () => {
  beforeEach(() => {
    resetCloudSaveForTests();
    replaceState(fresh());
  });

  it('un nouveau format n’est jamais écrasé', async () => {
    const server = fakeServer();
    server.put({ ...started('Ana', 500), v: 3 });
    replaceState(started('Ana', 100));
    linkAuth(USER);
    await startCloudSave({}, server.backend);
    expect(cloudStatus()).toBe('outdated');
    expect((server.row!.data as { v: number }).v).toBe(3);
    update((s) => void (s.wallet.gold = 1));
    await flushCloudSave();
    expect((server.row!.data as { v: number }).v).toBe(3);
  });

  it('un héros inconnu de cette version : la partie n’est ni reprise ni abîmée', async () => {
    const server = fakeServer();
    const future = started('Ana', 500);
    future.heroes.push({ ...structuredClone(future.heroes[0] ?? { uid: 1, level: 1, stars: 5 }), uid: 999, defId: 'heros-du-futur' } as never);
    server.put(future);
    replaceState(fresh()); // nouveau téléphone, vieille version
    linkAuth(USER);
    await startCloudSave({}, server.backend);
    expect(cloudStatus()).toBe('outdated');
    expect(getState().heroes.some((h) => h.defId === 'heros-du-futur')).toBe(false);
    expect((server.row!.data as PlayerState).heroes.some((h) => h.defId === 'heros-du-futur')).toBe(true);
  });
});
