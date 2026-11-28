// Les pages légales EN LIGNE (28/11/2026) : règles de confidentialité et conditions d'utilisation, demandées par Google
// (écran de connexion), Apple et les magasins. Fabriquées à chaque construction (plugin de vite.config.ts) à partir des
// MÊMES textes que dans le jeu (legal.ts) : confidentialite.html, conditions.html, mentions.html, à la racine du site.
// Une page = le texte français puis l'anglais (ancre #en), aux couleurs du jeu. Plus accueil.html : la présentation du jeu.
import { legalDoc, type LegalDoc } from './legal';

const PAGES: { doc: LegalDoc; file: string; fr: string; en: string }[] = [
  { doc: 'privacy', file: 'confidentialite.html', fr: 'Règles de confidentialité', en: 'Privacy policy' },
  { doc: 'terms', file: 'conditions.html', fr: "Conditions d'utilisation", en: 'Terms of service' },
  { doc: 'notice', file: 'mentions.html', fr: 'Mentions légales', en: 'Legal notice' },
];

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function body(doc: LegalDoc, lang: 'fr' | 'en'): string {
  return legalDoc(doc, lang).map((b) => ('h' in b ? `<h2>${esc(b.h)}</h2>` : `<p>${esc(b.p)}</p>`)).join('\n');
}

function page(p: (typeof PAGES)[number]): string {
  const others = PAGES.filter((x) => x !== p).map((x) => `<a href="${x.file}">${esc(x.fr)}</a>`).join(' · ');
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.fr)} — Fuze Arena - Hero Battle</title>
<link rel="icon" href="art/ui-px/icone-192.png">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Lilita+One&family=Fredoka:wght@500;600&display=swap">
<style>
  :root { color-scheme: dark; }
  body { margin: 0; background: #1b1426; color: #efe6ff; font: 500 16px/1.6 Fredoka, system-ui, sans-serif; }
  main { max-width: 720px; margin: 0 auto; padding: 28px max(18px, env(safe-area-inset-left)) 60px; }
  header { display: flex; align-items: center; gap: 14px; margin-bottom: 10px; }
  header img { width: 56px; height: 56px; border-radius: 14px; }
  .game { font-family: 'Lilita One', Fredoka, sans-serif; color: #ffcf5a; font-size: 20px; }
  h1 { font-family: 'Lilita One', Fredoka, sans-serif; font-weight: 400; color: #ffcf5a; font-size: 30px; margin: 18px 0 4px; }
  h2 { font-family: 'Lilita One', Fredoka, sans-serif; font-weight: 400; color: #fff; font-size: 20px; margin: 26px 0 6px; }
  p { margin: 6px 0; color: #d9cdee; }
  a { color: #ffcf5a; }
  .lang { margin: 6px 0 0; font-size: 14px; }
  hr { border: 0; border-top: 1px solid #4a3e5c; margin: 42px 0 10px; }
  footer { margin-top: 40px; font-size: 14px; color: #a898c0; }
</style>
</head>
<body>
<main>
<header><img src="art/ui-px/icone-192.png" alt=""><span class="game">Fuze Arena - Hero Battle</span></header>
<h1>${esc(p.fr)}</h1>
<p class="lang"><a href="#en">English version</a></p>
${body(p.doc, 'fr')}
<hr>
<h1 id="en">${esc(p.en)}</h1>
${body(p.doc, 'en')}
<footer>Un jeu de FAXSTUDIO – Simon Ribic · A FAXSTUDIO – Simon Ribic game<br>${others} · <a href="./">Jouer / Play</a></footer>
</main>
</body>
</html>
`;
}

/** Le nom du jeu, EXACTEMENT comme sur l'écran de connexion Google (même tiret) : Google les compare. */
const NAME = 'Fuze Arena - Hero Battle';
const HEROES = [['assassins-2', 'Kael'], ['angels-6', 'Elvyn'], ['mages-8', 'Eldra'], ['dragon-terre', 'Rocvar'], ['mages-3', 'Orin'], ['assassins-3', 'Sable']];

/**
 * La page de présentation (accueil.html), lisible sans se connecter : ce qu'est le jeu, à quoi sert la connexion,
 * les liens légaux (demande de Google pour valider le nom et le logo de l'écran de connexion, 28/11/2026).
 */
function home(): string {
  const heroes = HEROES.map(([id, n]) => `<figure><img src="art/vecto/${id}.webp" alt="${n}"><figcaption>${n}</figcaption></figure>`).join('');
  const links = PAGES.map((x) => `<a href="${x.file}">${esc(x.fr)}</a>`).join(' · ');
  const linksEn = PAGES.map((x) => `<a href="${x.file}#en">${esc(x.en)}</a>`).join(' · ');
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${NAME}</title>
<meta name="description" content="${NAME} : jeu mobile gratuit de héros en combat automatique. Rassemble ton équipe, fais-la grandir et conquiers l'arène.">
<link rel="icon" href="art/ui-px/icone-192.png">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Lilita+One&family=Fredoka:wght@500;600&display=swap">
<style>
  :root { color-scheme: dark; }
  body { margin: 0; background: radial-gradient(120% 70% at 70% 0%, #3a2a5c 0%, #1b1426 60%); color: #efe6ff; font: 500 17px/1.6 Fredoka, system-ui, sans-serif; }
  main { max-width: 760px; margin: 0 auto; padding: 30px max(18px, env(safe-area-inset-left)) 60px; }
  .top { display: flex; align-items: center; gap: 16px; }
  .top img { width: 84px; height: 84px; border-radius: 20px; box-shadow: 0 8px 24px #0008; }
  h1 { font-family: 'Lilita One', Fredoka, sans-serif; font-weight: 400; color: #ffcf5a; font-size: 34px; line-height: 1.1; margin: 0; }
  .tag { color: #d9cdee; margin: 4px 0 0; }
  h2 { font-family: 'Lilita One', Fredoka, sans-serif; font-weight: 400; color: #fff; font-size: 22px; margin: 30px 0 6px; }
  p, li { color: #d9cdee; }
  .play { display: inline-block; margin: 22px 0 6px; padding: 14px 34px; border-radius: 16px; background: linear-gradient(#ffd977, #e0a52c); color: #2a1a06;
    font-family: 'Lilita One', sans-serif; font-size: 22px; text-decoration: none; box-shadow: 0 6px 0 #9a6a14, 0 10px 24px #0007; }
  .heroes { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin: 22px 0; }
  figure { margin: 0; background: #2a2236; border: 1px solid #4a3e5c; border-radius: 16px; padding: 10px 6px 6px; text-align: center; }
  figure img { width: 100%; height: 150px; object-fit: contain; }
  figcaption { font-family: 'Lilita One', sans-serif; color: #ffcf5a; }
  a { color: #ffcf5a; }
  hr { border: 0; border-top: 1px solid #4a3e5c; margin: 42px 0 10px; }
  footer { margin-top: 36px; font-size: 14px; color: #a898c0; }
</style>
</head>
<body>
<main>
<div class="top"><img src="art/ui-px/icone-512.png" alt=""><div><h1>${NAME}</h1><p class="tag">Un jeu de héros en combat automatique, gratuit, sur téléphone.</p></div></div>
<a class="play" href="./">Jouer</a>
<div class="heroes">${heroes}</div>
<h2>Le jeu</h2>
<p>${NAME} est un jeu mobile où tu rassembles une équipe de héros, tu la fais grandir et tu l'envoies combattre. Les combats se jouent tout seuls : à toi de choisir les bons héros et de déclencher leurs sorts spéciaux au bon moment.</p>
<ul>
  <li>47 héros de quatre éléments (feu, eau, vent, terre), à invoquer, faire monter en niveau, en étoiles et à fusionner.</li>
  <li>Une campagne de 1 200 niveaux à travers huit régions, une tour, des donjons, des événements, l'arène, le Colisée et les guildes.</li>
  <li>Ton équipe continue de gagner du butin quand tu ne joues pas.</li>
</ul>
<h2>Pourquoi se connecter avec Google ou Apple ?</h2>
<p>C'est facultatif : on peut jouer en invité. Se connecter sert seulement à garder ta partie et à la retrouver sur un autre appareil. Le jeu reçoit ton adresse e-mail, ton nom si tu l'as partagé et un identifiant de compte, jamais de mot de passe ; rien n'est vendu ni utilisé pour la publicité.</p>
<p>${links}<br>Contact : faxprod.contact@gmail.com</p>
<hr>
<h1 id="en" style="font-size:28px">${NAME}</h1>
<p class="tag">A free auto-battle hero game for mobile.</p>
<p>${NAME} is a mobile game where you gather a team of heroes, grow them and send them into battle. Fights play out on their own: pick the right heroes and fire their special skills at the right moment.</p>
<ul>
  <li>47 heroes of four elements (fire, water, wind, earth) to summon, level up, star up and fuse.</li>
  <li>A 1,200-stage campaign across eight regions, a tower, dungeons, events, the arena, the Colosseum and guilds.</li>
  <li>Your team keeps earning loot while you are away.</li>
</ul>
<h2>Why sign in with Google or Apple?</h2>
<p>It is optional: you can play as a guest. Signing in only keeps your progress and lets you find it on another device. The game receives your e-mail address, your name if you shared it and an account ID, never a password; nothing is sold or used for advertising.</p>
<p>${linksEn}<br>Contact: faxprod.contact@gmail.com</p>
<footer>Un jeu de FAXSTUDIO – Simon Ribic · A FAXSTUDIO – Simon Ribic game · <a href="./">Jouer / Play</a></footer>
</main>
</body>
</html>
`;
}

/** Les pages à écrire à la racine du site : [nom du fichier, contenu]. */
export function legalPages(): [string, string][] {
  return [...PAGES.map((p): [string, string] => [p.file, page(p)]), ['accueil.html', home()]];
}
