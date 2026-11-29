// Après la reprise de la partie du compte, le jeu se recharge dessus (main.tsx). Jamais en boucle : pas deux fois en
// moins de 30 s. Mais (29/11) plus « une seule fois par session » : une seconde reprise plus tard remplaçait la partie
// sous un combat ou une fenêtre ouverte, sans recharger.
import { describe, expect, it } from 'vitest';
import { allowReload } from '../src/game/reload-guard';

function memory() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
}

describe('rechargement après reprise de la partie', () => {
  it('jamais deux fois en moins de 30 s, mais de nouveau ensuite', () => {
    const store = memory();
    expect(allowReload(store, 1_000)).toBe(true);
    expect(allowReload(store, 20_000)).toBe(false);
    expect(allowReload(store, 40_000)).toBe(true);
  });

  it('stockage indisponible : on ne recharge pas (pas de risque de boucle)', () => {
    const broken = { getItem: () => { throw new Error('no storage'); }, setItem: () => { throw new Error('no storage'); } };
    expect(allowReload(broken, 1_000)).toBe(false);
  });
});
