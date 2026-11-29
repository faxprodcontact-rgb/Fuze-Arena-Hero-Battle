// Sons et musique (29/11/2026) : les fichiers existent, la planche des effets est bien rangée, et chaque écran a sa
// musique (accueil, menus, combats, Événement et boss).
import { existsSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { musicFor, spellSound } from '../src/game/audio';
import { MUSIQUES, SONS, SONS_URL } from '../src/game/sons';

describe('sons et musique', () => {
  it('la planche des effets et les 4 musiques existent', () => {
    expect(statSync(`public/${SONS_URL}`).size).toBeGreaterThan(50_000);
    for (const m of MUSIQUES) expect(existsSync(`public/art/audio/musique-${m}.mp3`)).toBe(true);
  });

  it('la planche : chaque son a sa place, sans chevauchement', () => {
    let end = 0;
    for (const [name, [start, dur]] of Object.entries(SONS)) {
      expect(dur, name).toBeGreaterThan(0.02);
      expect(start, name).toBeGreaterThan(end);
      end = start + dur;
    }
  });

  it('chaque écran a sa musique', () => {
    expect(musicFor('campaign')).toBe('accueil');
    expect(musicFor('heroes')).toBe('menus');
    expect(musicFor('summon')).toBe('menus');
    expect(musicFor('campaign', { kind: 'campaign' })).toBe('combat');
    expect(musicFor('adventure', { kind: 'arena' })).toBe('combat');
    expect(musicFor('adventure', { kind: 'event' })).toBe('evenement');
    expect(musicFor('guild', { kind: 'guildBoss' })).toBe('evenement');
    expect(musicFor('adventure', { kind: 'dungeon', damageMode: true })).toBe('evenement');
  });

  it('un sort spécial sonne selon l’élément de celui qui le lance', () => {
    expect(spellSound('fire')).toBe('spell-fire');
    expect(spellSound('water')).toBe('spell-water');
    expect(spellSound('earth')).toBe('spell-earth');
    expect(spellSound('wind')).toBe('spell-wind');
    expect(spellSound('???')).toBe('cast');
  });
});
