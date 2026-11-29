// Le tchat sans texte libre (29/11) : seulement des phrases toutes faites et des autocollants.
import { describe, expect, it } from 'vitest';
import { CHAT_PHRASES, CHAT_STICKERS } from '../src/core/data/chat';
import { botChatter, sendChat } from '../src/game/state/actions';
import { t } from '../src/game/i18n';
import { fresh, getState, replaceState } from '../src/game/state/store';

describe('tchat', () => {
  it('refuse tout ce qui n’est pas une phrase ou un autocollant prévu', () => {
    replaceState(fresh(Date.now()));
    expect(sendChat({ say: 'gg' }, 'world')).toBe(true);
    expect(sendChat({ sticker: 'trophy' }, 'world')).toBe(true);
    expect(sendChat({ say: 'un texte libre' }, 'world')).toBe(false);
    expect(sendChat({ sticker: 'nimporte' }, 'world')).toBe(false);
    expect(getState().worldChat.filter((m) => m.me)).toHaveLength(2);
  });
  it('chaque phrase a son texte, et les joueurs fictifs ne parlent qu’avec elles', () => {
    for (const k of CHAT_PHRASES) expect(t(`chat.say.${k}`)).not.toBe(`chat.say.${k}`);
    replaceState(fresh(Date.now()));
    botChatter('world');
    for (const m of getState().worldChat) {
      expect(m.text).toBeUndefined();
      expect(m.say ? (CHAT_PHRASES as readonly string[]).includes(m.say) : (CHAT_STICKERS as readonly string[]).includes(m.sticker!)).toBe(true);
    }
  });
});
