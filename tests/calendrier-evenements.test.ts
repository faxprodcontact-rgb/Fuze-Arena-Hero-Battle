// Le calendrier d'événements (29/11) : un nouveau portail spécial et une nouvelle zone d'Événement tous les 14 jours.
import { describe, expect, it } from 'vitest';
import { heroDef } from '../src/core/data/heroes';
import { BANNER_CYCLE, EVENT_CALENDAR_START, EVENT_PERIOD_DAYS, bannerAt, eventEndsAt, eventIdAt, eventPeriod } from '../src/core/data/summon';
import { t } from '../src/game/i18n';
import { currentBanner, eventOf } from '../src/game/state/actions';
import { fresh, getState, replaceState, update } from '../src/game/state/store';

const DAY = 86_400_000;

describe("calendrier d'événements", () => {
  it('chaque groupe : des Légendaires, un nom et un nom court, des identifiants uniques', () => {
    expect(new Set(BANNER_CYCLE.map((b) => b.id)).size).toBe(BANNER_CYCLE.length);
    for (const b of BANNER_CYCLE) {
      expect(b.heroes.length).toBeGreaterThanOrEqual(2);
      for (const id of b.heroes) expect(heroDef(id).rarity).toBe('legendary');
      expect(t(`banner.${b.id}`)).not.toBe(`banner.${b.id}`);
      expect(t(`banner.${b.id}.short`)).not.toBe(`banner.${b.id}.short`);
    }
  });
  it('change tous les 14 jours, tourne en boucle, un nouvel événement à chaque période', () => {
    expect(bannerAt(EVENT_CALENDAR_START).id).toBe('dragons-2711');
    expect(eventIdAt(EVENT_CALENDAR_START + DAY)).toBe('dragons-2711'); // les sauvegardes d'avant gardent leur partie
    const next = EVENT_CALENDAR_START + EVENT_PERIOD_DAYS * DAY;
    expect(bannerAt(next).id).toBe(BANNER_CYCLE[1]!.id);
    expect(eventEndsAt(EVENT_CALENDAR_START)).toBe(next);
    const ids = new Set<string>();
    for (let p = 0; p < 26; p++) ids.add(eventIdAt(EVENT_CALENDAR_START + p * EVENT_PERIOD_DAYS * DAY + DAY));
    expect(ids.size).toBe(26); // un an : 26 événements différents
    expect(eventPeriod(EVENT_CALENDAR_START + 365 * DAY)).toBe(26);
    expect(bannerAt(EVENT_CALENDAR_START + BANNER_CYCLE.length * EVENT_PERIOD_DAYS * DAY).id).toBe('dragons-2711');
  });
  it("l'Événement repart à la difficulté 1 quand la période change", () => {
    const s = fresh(Date.now());
    s.event = { id: eventIdAt(Date.now()), difficulty: 4 };
    replaceState(s);
    expect(eventOf(getState()).difficulty).toBe(4);
    const before = currentBanner().id;
    update((st) => void (st.timeShift += EVENT_PERIOD_DAYS * DAY));
    expect(eventOf(getState()).difficulty).toBe(1);
    expect(currentBanner().id).not.toBe(before);
  });
});
