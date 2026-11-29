// Points rouges des onglets (29/11/2026, retouches Unslop validées par le propriétaire) : seulement pour ce qui se
// récupère tout de suite ou ce qui vient de s'ouvrir, pas pour les essais du jour (sinon ils sont toujours allumés).
import { beforeEach, describe, expect, it } from 'vitest';
import { UNLOCKS } from '../src/core/data/modes';
import { fresh, replaceState, update } from '../src/game/state/store';
import { tabDots } from '../src/game/ui/dots';

function veteran() {
  const s = fresh(Date.now());
  s.named = true;
  s.tutorial = -1;
  s.campaign.cleared = Math.max(...Object.values(UNLOCKS)) + 10;
  // tous les modes déjà vus : plus rien de « nouveau »
  s.seen = [...Object.keys(UNLOCKS)] as never;
  return s;
}

describe('points rouges des onglets', () => {
  beforeEach(() => replaceState(veteran()));

  it('Aventure : pas de point pour de simples essais du jour', () => {
    expect(tabDots.adventure(veteran())).toBe(false);
  });

  it('Aventure : un point quand une mission est finie et à récupérer', () => {
    const s = veteran();
    s.daily.missions = [{ id: 'm', templateId: 'patrol', heroUids: [], startedAt: 1, claimed: false }];
    expect(tabDots.adventure(s)).toBe(true);
  });

  it('Guilde : pas de point permanent tant qu’on n’a pas rejoint de guilde', () => {
    const s = veteran();
    s.guild.joined = null;
    expect(tabDots.guild(s)).toBe(false);
  });

  it('Guilde : un point quand elle vient de s’ouvrir', () => {
    const s = veteran();
    s.seen = s.seen.filter((f) => f !== 'guild');
    expect(tabDots.guild(s)).toBe(true);
    update(() => undefined);
  });
});
