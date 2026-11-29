// Le Colisée retiré (29/11, décision du propriétaire) : une vieille sauvegarde récupère ses insignes et sa récompense.
import { describe, expect, it } from 'vitest';
import { checkMail, claimMail } from '../src/game/state/actions';
import { BADGE_TO_TOKENS, COLISEUM_MAIL, retireColiseum } from '../src/game/state/migrate';
import { fresh, getState, replaceState } from '../src/game/state/store';
import type { PlayerState } from '../src/game/state/types';

describe('Colisée retiré', () => {
  it('insignes et récompense en attente rendus par le courrier, une seule fois', () => {
    const s = fresh(Date.now());
    s.named = true;
    s.wallet.badge = 500;
    (s as PlayerState).coliseum = { pending: { gems: 200, badge: 100 } };
    retireColiseum(s);
    expect(s.coliseum).toBeUndefined();
    expect(s.wallet.badge).toBe(0);
    expect(s.mail?.personal?.[COLISEUM_MAIL]).toEqual({ arenaTokens: Math.round(600 * BADGE_TO_TOKENS), gems: 200 });
    retireColiseum(s); // rien de plus la deuxième fois
    expect(s.mail?.personal?.[COLISEUM_MAIL]).toEqual({ arenaTokens: 720, gems: 200 });
    replaceState(s);
    checkMail();
    const tokens = getState().wallet.arenaTokens;
    claimMail(COLISEUM_MAIL);
    expect(getState().wallet.arenaTokens).toBe(tokens + 720);
  });

  it('rien pour une sauvegarde sans Colisée', () => {
    const s = fresh(Date.now());
    retireColiseum(s);
    expect(s.mail?.personal?.[COLISEUM_MAIL]).toBeUndefined();
  });
});
