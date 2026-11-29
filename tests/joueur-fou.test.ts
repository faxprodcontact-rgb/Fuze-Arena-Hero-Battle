// Le « joueur fou » (contrôle complet du 29/11) : des centaines d'actions au hasard, la sauvegarde doit rester saine
// (ni monnaie négative, ni héros fantôme dans une section, une mission, la défense ou l'Événement, ni objet orphelin).
import { describe, expect, it } from 'vitest';
import { crazy } from '../simulations/joueur-fou';

describe('joueur fou', () => {
  it('600 actions au hasard sans plantage ni sauvegarde abîmée', () => {
    const { errors } = crazy(11, 600);
    expect([...errors.keys()]).toEqual([]);
  }, 120_000);
});
