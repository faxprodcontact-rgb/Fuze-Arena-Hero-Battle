// Le tchat sans texte libre (29/11/2026, décision du propriétaire : pas de modération à faire seul face à des mineurs) :
// on n'envoie que des phrases toutes faites (textes `chat.say.<id>` de src/game/i18n.ts, montrées dans la langue de
// celui qui lit) et des autocollants (des pictos de icons.webp).
export const CHAT_PHRASES = [
  'hello', 'gg', 'thanks', 'wow', 'legend', 'boss', 'help', 'team', 'stuck', 'guild', 'back', 'night',
] as const;
export type ChatPhrase = (typeof CHAT_PHRASES)[number];

export const CHAT_STICKERS = [
  'owl-happy', 'owl-surprised', 'owl-explain', 'owl-point', 'trophy', 'gift', 'crown', 'star',
] as const;
export type ChatSticker = (typeof CHAT_STICKERS)[number];
