# Fuze Arena – Hero Battle — notes pour Claude

Jeu mobile de héros automatique (style AFK Arena / Idle Heroes / Hero Wars), destiné à l'App Store puis
Google Play. Le propriétaire n'est pas développeur : lui répondre en français, simplement, sans jargon.

- Cahier de conception (la référence, document vivant, à lire avec les outils de documents Claude) :
  https://claude.ai/artifact/EBxryovSeVavxCCEd4koMv
- Résultats des simulations d'équilibrage : `docs/simulations.md`.

## Où en est le projet

**Reprise : lire `docs/reprise.md`** (état, décisions du propriétaire, reste à faire, serveur, rappels), puis
**`docs/methodes.md`** (le propriétaire, ses outils, vérifier et mesurer dans le vrai jeu, publier en détail, leçons
Phaser). Revue du 29/11 en texte : `docs/revue-2026-11-29.md` ; copie de lecture du cahier (en retard sur le jeu) :
`docs/cahier-copie-2026-11-29.md`. Branche de travail : `claude/nifty-cori-j7efrw` (`main` ne porte que les workflows).

Le journal détaillé de chaque version (décisions, leçons, outils de contrôle) est dans `docs/journal.md` : y chercher
une partie (`grep -n`) avant de la retoucher, plutôt que de tout relire.

- Étapes 1 (conception) et 2 (prototype du combat) faites. En cours : **interface et graphismes** (le propriétaire
  veut l'interface parfaite avant la suite), sur la version complète jouable hors ligne (sauvegarde sur le téléphone).
- Site de test : https://faxprodcontact-rgb.github.io/Fuze-Arena-Hero-Battle/ — mis en ligne à chaque envoi par
  `.github/workflows/site-test.yml` (branche `gh-pages`, jamais à la main). Les téléphones se mettent à jour seuls
  (`src/game/updater.ts`, `version.json`). Copie claude.ai : https://claude.ai/artifact/EigGhykFPgfeb7L1UoYfDX (`dist/`,
  CSS dans la page, plusieurs fichiers `assets/` : publier les nouveaux, retirer les anciens ; **511 fichiers au plus** : on n'y
  met pas `art/vecto/repos/`, le jeu montre alors l'image fixe, ni les planches des spéciales `art/vecto/jeu/*-s.webp`, le
sort se joue alors avec les images de l'attaque ; ni les pages légales `*.html`, `icone-512/1024.png`), à republier à chaque envoi.
- Publier : changer `src/game/version.ts`, `npx tsc --noEmit`, `npm test`, `npm run build`, une note courte dans
  `docs/journal.md`, commit, envoi, copie claude.ai.
- **Première version acceptée par Apple le 30/11.** Les envois TestFlight se font **seulement sur demande du propriétaire**
  (envoi n°6 = v0.84.0 sous 0.84.0 ; n°7 = v0.84.0 sous 0.78.0, accepté par Apple ; n°8 = v0.86.2 sous 0.78.0, le 30/11) ; sinon les modifications vont seulement sur le site de test (envoi sur la branche).
  **Numéro montré à Apple fixe** : `STORE_VERSION` de `src/game/version.ts` (0.78.0, le groupe accepté), pour que chaque envoi
  passe vite (comme AVA) ; la copie de `testflight.yml` qui le lit est sur la branche de travail : lancer avec « Use workflow
  from » = `claude/nifty-cori-j7efrw` (celle de `main` prend encore `APP_VERSION`).
- **TestFlight** (28/11, même méthode qu'AVA) : GitHub → Actions → « TestFlight » → Run workflow. Le fichier
  `.github/workflows/testflight.yml` vit sur la branche **`main`** (seul endroit où GitHub propose le bouton) et prend le
  jeu sur la branche choisie (par défaut celle du site de test). Le jeu construit (`dist/`) est emballé en application
  iPhone par Capacitor **pendant la fabrication** (rien dans le code du jeu, pas de dossier `ios/`), signé par Xcode avec
  la clé App Store Connect (secrets `APPLE_TEAM_ID`, `APPSTORE_KEY_ID`, `APPSTORE_ISSUER_ID`, `APPSTORE_KEY_P8`, la même clé
  qu'AVA) puis envoyé. Bundle ID `com.fuzearena.herobattle`, version = `src/game/version.ts`, numéro = numéro de la
  fabrication. Case « Essai seulement » : simulateur + captures d'écran, rien n'est envoyé. iPhone seulement, portrait.
  Connexion Google / Apple **allumée** depuis la v0.78.0 : page dans le navigateur du téléphone, retour par
  `com.fuzearena.herobattle://login-callback` (`startNative()` de `src/game/auth-supabase.ts`, `docs/connexion-comptes.md` §3).
- Disposition (inspirée d'AFK Arena / Idle Heroes) : accueil = combat permanent (`idle-scene.ts`) avec médaillons sur
  les bords (colonnes repliables), coffre / Combattre / butin rapide en bas ; écran de préparation (`screens/prep.tsx`)
  avant chaque combat ; réglages par l'avatar (plus aucun outil de test dans le jeu depuis la v0.56.0 : les modes
  s'ouvrent avec la campagne, `UNLOCKS` de `src/core/data/modes.ts`).
- Décidé : plus de camps ; la fusion demande des héros du **même élément**. Le mode Défense est supprimé ; le **Colisée** qui l'avait remplacé
  est **retiré le 29/11** (décision du propriétaire : on garde l'Arène ; insignes rendus en jetons d'arène par courrier,
  `retireColiseum` de `state/migrate.ts` ; parchemin rouge passé dans la boutique de l'Arène). Le Boss du jour est remplacé par l'**Événement**
  (v0.71.0 : 20 niveaux en chemin, équipe inscrite, vie gardée, bonus tous les 2 niveaux, 3 essais par jour ; `src/core/data/event.ts`).
- Héros : **47 héros** (36 de `HERO_IDS` + 8 monstres de clan devenus héros, `CLAN_HEROES`, dessin par `heroArt()` de `look.ts`,
  + les 3 dragons), tous dessinés et animés en vectoriel (`HERO_IDS` de `src/core/data/heroes.ts` ; les 36 autres
  gabarits sont retirés, une vieille sauvegarde reçoit un dédommagement par courrier : `src/game/state/migrate.ts`).
  Effets dans `src/core/battle/`, textes par `src/game/describe.ts`, équipements dans `src/core/data/items.ts`. Courrier :
  `src/core/data/mail.ts` (un `id` unique, jamais réutilisé ; `personal` = cadeau rangé dans la sauvegarde). **Liste de vœux**
  (v0.80.0, `WISHLIST_SIZE` de `core/data/summon.ts`, `WishModal` de `screens/summon.tsx`) ; **aide discrète en cas de blocage**
  en campagne (`STUCK_HELP` de `core/data/campaign.ts`, jamais affichée, demande du propriétaire) ; **puissance conseillée**
  affichée à part (`advisedPower`, `ADVICE_ANCHORS`). Contrôle de la sauvegarde : `simulations/joueur-fou.ts`. Tutoriel :
  `src/game/ui/tutorial.tsx` (il vise les éléments par sélecteurs CSS ; depuis le 28/11 on commence SANS héros : premier
  tirage au hasard, combat, coffre, niveau +1, cadeau de 10 invocations `tutorialGift`, tirage ×10, section ; refait le 29/11 :
  bulle du hibou + main à CHAQUE demande, tout le reste bloqué, impossible à passer, reprise `lost` ; le 7e jour de
  connexion donne un Légendaire AU CHOIX, `LegendPickModal` de `screens/login.tsx`).
- **Tout le jeu est en VECTORIEL** (v0.65.0, 27/11 : le pixel art HD et ses chaînes sont supprimés, plus de drapeau
  `?vecto`). Outils, tous dans `refonte-graphique/ui-moderne/` :
  - dessin et animation d'un personnage : `heros/<nom>/` ou `monstres/<nom>/` (`<nom>.py`, `anim.py` ; outil commun
    `heros/atelier.py`, visage `heros/visage.py`) ; image des menus `public/art/vecto/<id>.webp` (+ `-160`), mesures
    dans la table `VECTO` de `src/game/vecto.ts` (`vectoFig`) ;
  - **planche de combat** : `jeu.py` dans le dossier, puis `python3 refonte-graphique/ui-moderne/jeu_export_vecto.py
    heros/<nom>` → `public/art/vecto/jeu/<id>.webp` + `src/game/vecto-anim.ts` GÉNÉRÉ (consigne **`EXPORT-JEU.md`** ;
    budget 4,2 Mo par planche ; **depuis le 29/11 la spéciale a sa propre planche `<id>-s.webp`**, 12-14 images/s,
    chargée quand la jauge passe la moitié, retirée après le sort ; contrôle en vrai combat : `combat-video.cjs`, temps virtuel) ;
  - têtes (cartes du combat et visages des menus) : `heros/tetes.py` → `public/art/vecto/v/<id>.webp` ;
  - **sorts spéciaux** (v0.75.0) : toujours dessinés avec `heros/effets_pro.py` (formes fusionnées, vraies courbes, jamais
    de formes posées l'une sur l'autre ; `accrocher()` dans `anim.py`) ;
  - effets reçus des sorts d'équipe : `effets/recus.py` → `public/art/vecto/fx/`, `src/game/vecto-fx.ts` ;
  - **signe du repos** (l'élément propre à chaque héros qui bouge lentement, au combat et dans les menus en grand) :
    `signe(T)` dans `anim.py`, `heros/repos.py` → `art/vecto/repos/` + `vecto-repos.ts`, `ui/vecto-live.tsx` (consigne **`heros/REPOS.md`**) ;
  - écran de chargement : `chargement/chargement.py` → `public/art/chargement/` + bloc « chargement » d'`index.html` (v0.66.0) ;
  - icône de l'appli (tête d'Elvyn, 29/11) : `icone/icone.py` → `public/art/ui-px/icone-*.png` ; le logo du chargement reste celui de
    `pixel/ui/logo_hd.py` (le 29/11, le propriétaire a refusé une version « pierre et cristaux » : pas l'esprit du jeu) ;
  - fonds : `fonds/<clan>/<clan>.py` puis `fonds/assemble_ts.py` → `public/art/vecto/fonds/` (`<clan>-menu.webp` :
    image réduite pour les menus), `src/game/fond-vecto.ts` (lu par `bg/fond-px.ts`).
  Au combat : `src/game/hd-fight.ts` (corps à corps jusqu'à la cible, projectile jusqu'à la vraie case, lumière de
  charge, sorts d'équipe et effets reçus) ; test `tests/images.test.ts` (toutes les images existent).
- **8 clans** (2 par élément : Arachné et Méduse = terre, Kesha et Barzul = eau, Lenore et Kael = feu, Orin et Eldra =
  vent) : un général (un héros, joue les boss, dessiné plus grand), 3 monstres `mon-<clan>-<rôle>` et un décor animé
  (`refonte-graphique/ui-moderne/fonds/`, `public/art/vecto/fonds/`, `src/game/fond-vecto.ts`, `src/game/bg/fond-px.ts`).
  `src/game/look.ts` choisit le clan et son décor selon le mode (campagne : une région = un clan, son élément et son décor du
  premier au dernier chapitre, ordre vent, eau, terre, feu deux fois : `CLANS` de look.ts = `REGION_ELEMENTS` de
  core/stages.ts, régions de 2 à 5 chapitres `REGION_CHAPTERS` ; tour ; donjons ;
  boss ; arène). **Grands boss** (un par élément, `ui-moderne/monstres/` dragon, leviathan, titan, oiseau-tempete ; ids `boss-feu`, `boss-eau`, `boss-terre`, `boss-vent`) :
  boss du jour, de guilde et fin de chaque région (seul, au milieu) dès qu'ils sont exportés, sinon le général du clan.
  Décors : une plateforme rectangulaire d'un bord à l'autre (**jamais de rond au sol**), tout est posé.
- Anciens essais graphiques (pas dans le jeu) : personnages redessinés par le code `refonte-graphique/vecto/` (page
  https://claude.ai/artifact/5qE3vDUzsMFMQVC4ywqLrK, lire `vecto/GUIDE.md`). Les anciens dessins (Hailuo, décors dessinés
  par le code, 72 héros pixel en v0.56.0, puis tout le pixel art HD en v0.65.0) et leurs chaînes de fabrication sont
  supprimés (historique git ; ce qui reste de `refonte-graphique/pixel/` : `pixel/LISEZMOI.md`) ; pictos : `icons.webp`, en style moderne (v0.59.0)
  (`refonte-graphique/ui-moderne/pictos/fabrique.py` ; l'ancienne chaîne pixel `pixel/ui/pictos/assemble.py` demande `--pixel` ; petits signes (SVG lisses) et halo : `style.css`, `anim.css`).
- **Interface en nouvelle DA, partie par partie** (demande du 25/11) : plan, inventaire et outils dans
  `refonte-graphique/pixel/ui/` (lire `PLAN.md`) ; partie 1 faite en v0.57.0 (chargement, logo, icône d'application).
  **Style « moderne » choisi le 26/11 : lire `refonte-graphique/pixel/ui/STYLE.md`** (jetons en tête de
  `src/game/ui/style.css` : fond raisin, couleurs à rôle, arrondis, ombres douces ; **plus de fond blanc depuis la v0.69.0 :
  fenêtres et cartes en pierre sombre comme l'autel de la fusion, `ui/theme-sombre.css`** ;
  plus de pièces en pixels ni de `?skin=`) ; tout le jeu est passé (v0.59.0), sections dans
  `src/game/ui/sections/<section>.css` ; **boutons « Pierre de l'arène »** (v0.60.0, `ui/buttons.ts`, classes `bt-<teinte>`) ; **habillage pierre grise et or** (v0.63.0 : `ui/theme.ts` + `theme-pierre.css` GÉNÉRÉ par `npx tsx refonte-graphique/ui-moderne/theme/pierre.ts` : le relancer après tout changement de couleur dans un CSS) ;
  fonds des menus dessinés par le code (`ui/backdrop-kit.tsx`, `backdrop-*.tsx`, préparation `formation-stage.tsx`). Personnages, monstres, décors : en vectoriel.
- Interface : polices **Lilita One** (titres, chiffres) et **Fredoka** (textes), `font-synthesis: none`, jamais
  `fontStyle: 'bold'` dans Phaser. Composants communs : `ui/kit.tsx` (`HeroCard` = le héros en entier, `CardFigure`),
  `ui/chrome.tsx` (`ChromeDefs` posé une fois, jamais caché ; `BarArt` toujours **dernier enfant** de sa barre).
  **Toutes les fenêtres s'ouvrent au milieu de l'écran.** Combats : **tous les coups en même temps** depuis la v0.79.0
  (`together` de `fight-view.ts`, plus de « chacun son tour »), à la vitesse d'avant (le propriétaire a refusé l'accélération) ;
  **coups plus forts** depuis la v0.80.0 (`HP_SCALE` de `core/battle/types.ts` : la vie de tous ×0,62 au combat) ; un coup
  ne part que si sa cible est à sa place (`away` / `landAt` de `fight-view.ts`). Combat plein écran, interface qui flotte dessus (pause, pilules,
  AUTO/vitesse ronds, cartes des héros) : `hud-art.tsx` + `battle-scene.ts`. Tirage : `sections/summon-reveal.tsx` (le héros sort du portail, plus de cartes).
- **Sauvegarde en ligne** (v0.77.0, 28/11) : la partie d'un compte lié est gardée dans Supabase (table `saves`) et suit
  le joueur d'un téléphone à l'autre ; l'invité reste sur le téléphone. Tout est dans `src/game/cloud-save.ts` (règles en
  tête du fichier), fenêtre « Quelle partie garder ? » dans `ui/sign-in.tsx`. Le téléphone écrit encore lui-même sa
  ligne (pas de fonctions du serveur) : `docs/connexion-comptes.md` §4.
- **Application Android** (28/11) : GitHub → Actions → « Application Android (.apk) » (`apk.yml` sur `main`, même principe
  que TestFlight) ; fichier public : `https://github.com/faxprodcontact-rgb/Fuze-Arena-Hero-Battle/releases/download/android/Fuze-Arena.apk`.
  Clé de signature d'essai dans les secrets `ANDROID_KEYSTORE_B64` / `ANDROID_KEYSTORE_PASSWORD` (copie sur le Mac du propriétaire).
- **Connexion Google / Apple** (26/11) : étape « Bienvenue » avant le nom (`NameScreen`), ligne du compte dans les
  Réglages, invité par défaut (champ `auth` de la sauvegarde) ; tout passe par `src/game/auth.ts` (éteint tant que
  `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` manquent : fenêtre « Bientôt disponible »). Comptes à créer, branchement,
  invité → compte lié : **`docs/connexion-comptes.md`**.
- **Refonte des héros en vectoriel animé** (décidée le 26/11 après l'essai de Kael, dans le jeu depuis la v0.65.0) : un héros = un dossier
  `refonte-graphique/ui-moderne/heros/<nom>/` (outil commun `atelier.py`, modèle `kael/`), sorties `pixel/sortie/ui/vecto/<nom>/`
  (`STATUT.txt`), images `public/art/vecto/<id>.webp`, table `VECTO` de `src/game/vecto.ts`.
  Page de suivi : `python3 refonte-graphique/ui-moderne/heros/suivi.py` → https://claude.ai/artifact/L59gwsBUz9SPcEG272Jh4c.
  **Visage : toujours construit avec `heros/visage.py`** (placer / verifier / guide_svg ; contrôle `visage.png`), le plus gros
  défaut relevé par le propriétaire (yeux, nez, bouche incohérents ; nez de profil sur un visage de 3/4).
  Avis du propriétaire (notes, cercles au doigt, OK / à reprendre) : `python3 refonte-graphique/ui-moderne/heros/avis.py`
  → https://claude.ai/artifact/D5UVkXKfKg8AmFzy5Ezart (republier avec root = dépôt et `avis/fichiers.json` ; ses notes se lisent
  avec ArtifactData, collection `avis`, un document par héros : text, status ok/redo, strokes en 0-1000).
  **3 dragons** (27/11, même famille qu'Elvyn = eau) : Brasyr feu, Rocvar terre, Venthys vent (`heros/brasyr|rocvar|venthys/`,
  images `dragon-feu|terre|vent`), héros Légendaires jouables, avec leur planche de combat (liste `NOUVEAUX` de `suivi.py`).
  **Monstres en vectoriel** (27/11) : 16 monstres de clan + 4 grands boss, `refonte-graphique/ui-moderne/monstres/<nom>/`, sorties `pixel/sortie/ui/vecto/<nom>/` ;
  avis à part : `python3 refonte-graphique/ui-moderne/heros/avis.py --monstres` → https://claude.ai/artifact/JgkepjcHadyFrT3UUpMqD8 (même base `avis`, liste `MONSTRES`).
  État au 27/11 (détail : `docs/journal.md`, « Refonte en vectoriel animé ») : héros après 4 tours d'avis, monstres après 1 tour ;
  tout est au combat depuis la v0.65.0.
  **Fonds de combat en vectoriel** (27/11, les 8 clans) : `refonte-graphique/ui-moderne/fonds/<clan>/<clan>.py` (modèle `kael/`), images
  `public/art/vecto/fonds/`, calques dans `src/game/fond-vecto.ts` GÉNÉRÉ par `fonds/assemble_ts.py` (chaque clan écrit son `meta.json`) ;
  lus par `bg/fond-px.ts`. Le combat agrandit ×1,4 et ne montre que x 84-506 ; plateforme dès y 800 ; cartes dès 985.
- **Sons et musique** (29/11, choix du propriétaire : tout gratuit, jamais de musique pixel ; **musiques en fantaisie
  orchestrale depuis le 30/11**, la « chill house » est écartée) : `src/game/audio.ts` (effets en Web Audio, musiques en `<audio>` branchés sur Web Audio pour le volume iPhone,
  tout démarre au premier toucher ; réglages Sons / Musique). Effets : UNE planche `public/art/audio/sons.mp3` +
  `src/game/sons.ts` GÉNÉRÉS par `python3 outils-audio/fabrique_sons.py` (sons libres CC0 dans `outils-audio/sources/`
  + sorts de feu, vent, terre, tirs et carillons fabriqués par le script). Musiques OpenGameArt CC0 (accueil, menus, combat,
  Événement/boss) : `public/art/audio/musique-*.mp3`, refaites par `--musiques <dossier>`. Licences et pages :
  **`outils-audio/SOURCES.md`** (à garder à jour : rien sans licence vérifiée). Le combat de l'accueil est silencieux
  (`quiet` d'idle-scene.ts) ; un son de combat passe par `playSfx` de fight-view.ts (jamais `sound` : c'est Phaser).
- Plus tard : profil du joueur, événements, Siège. Ensuite (décision du 29/11) : serveur (Supabase) avec le social réel
  (vrais amis, guilde, tchat sans texte libre) → habillage → **bêta fermée** (≈ 20 testeurs, 1 mois) → argent réel →
  lancement. On garde l'Arène, le Colisée sera retiré. Décisions et reste à faire : `docs/reprise.md`.

### Leçons à garder (demandes du propriétaire)

- Plus aucune rayure ni hachure, ni rayons répétés ; signes inventés, jamais de lettres ; une seule lumière (en haut à
  droite) ; tout élément est posé au sol ; de l'air autour du sujet ; sous une grille de tuiles, un décor calme.
- Un seul contour par personnage ou objet dessiné, ombres douces entre les morceaux (jamais un contour par morceau).
- **iPhone (Safari) plante par manque de mémoire graphique** (26/11) : jamais de flou SVG (`feGaussianBlur`) sur une grande
  forme, jamais un morceau de grande planche affiché en l'agrandissant (une image par picto : `art/icons/<nom>.webp`),
  jamais de bande d'images animée par carte, **un seul `Phaser.Game` pour toute l'appli** (`src/game/stage.ts`, `show` ;
  jamais de `new Phaser.Game` ailleurs ; dessins d’un combat chargés par `needImage` et gardés sous un plafond de 48 Mo (24 Mo quand le jeu dort, dans les menus : v0.85.2),
  `texture-budget.ts`). Outils utilisés pour le
  trouver (boîte noire `?diag=1`, `?leger=1`, test automatique `?bisect=1`) : retirés en v0.63.2, à retrouver dans
  l'historique git (`src/game/diag.ts`) si un plantage revient.
- Écrans sans défilement quand c'est possible (vérifier sur plusieurs tailles de téléphone, encoche comprise).
- Ne jamais cacher un `TitleBanner` par `display: none` (dégradés partagés) ; dans le CSS, jamais `url(art/…)` (passer
  l'adresse par un `style` dans le TSX) ; depuis les menus, passer par `src/game/scenes.ts` pour lancer un combat.
- « Main droite », « œil gauche » = ceux **du personnage** (à gauche de l'image pour sa droite).
- Avant de montrer un dessin : le regarder en grand, vérifier la liste de contrôle de `refonte-graphique/LISEZMOI.md`,
  et le montrer dans l'écran réel du jeu.

## Organisation du code

| Dossier | Rôle |
|---|---|
| `src/core/` | Règles du jeu, **sans aucun affichage** : le même code servira au téléphone, au serveur et aux simulations |
| `src/core/data/` | Tous les réglages (héros, monstres, étoiles, fusion, invocations, économie, campagne, modes, boutique). On équilibre ici, pas ailleurs |
| `src/core/battle/` | Moteur de combat déterministe (graine + choix du joueur = combat rejouable par le serveur) |
| `src/game/state/` | État du joueur et **toutes ses actions** (`actions.ts` = la seule porte d'entrée ; à brancher sur le serveur plus tard) |
| `src/game/ui/` | Menus (Preact) : `app.tsx` (coquille), `screens/*` (un fichier par écran), `kit.tsx`, `style.css` |
| `src/game/fight-view.ts` | Base commune des scènes de combat (personnages, coups, chiffres) |
| `src/game/stage.ts` | Le seul jeu Phaser de l'appli : chaque écran (accueil, combat, Colisée, aperçu) y affiche sa scène (`show`), le jeu dort entre deux |
| `src/game/battle-scene.ts` | Écran de combat (Phaser), utilisé par tous les modes |
| `src/game/idle-scene.ts` | Combat permanent de l'accueil (image du butin hors ligne) |
| `src/game/hd-fight.ts` + `vecto-anim.ts` | Personnages au combat : leurs planches vectorielles (générées par `jeu_export_vecto.py`) et leur mise en scène |
| `src/game/look.ts` | Clan des monstres, général, grand boss et décor animé de chaque combat (`bg/fond-px.ts`, `fond-vecto.ts`) |
| `src/game/art.ts` + `vecto.ts` | Couleurs, têtes (`art/vecto/v/`, `tetes.py`) et héros en pied (`art/vecto/`) des menus |
| `src/game/i18n.ts` | Tous les textes, français et anglais |
| `simulations/` | Joueurs virtuels qui jouent des mois en accéléré pour vérifier le rythme |
| `tests/` | Tests automatiques des règles |
| `docs/` | Résultats des simulations |

Commandes : `npm run dev` (jeu en local), `npm run build` (construit `dist/`), `npm test` (tests),
`npm run verifier` (vérification du code), `npm run simuler` (rapport de progression),
`npm run simuler -- --calibrer` (recalcule la difficulté de la campagne, à recopier dans `src/core/data/campaign.ts`),
`npm run combat` (force des monstres à puissance égale), `npx tsx simulations/premiers-jours.ts` (première semaine du
vrai jeu jouée par un joueur automatique).

## Règles de travail

- **Pas de phrases évidentes dans le jeu.** Ne jamais écrire de texte qui explique ce que tout le monde devine
  (exemple interdit : « L'invocation sert à obtenir des héros plus forts » au-dessus du bouton d'invocation).
  Écrans dégagés : un titre, des icônes, des chiffres. Montrer par un geste plutôt que par un texte.
- **Le serveur est le juge** : invocations, achats, monnaies et récompenses sont décidés côté serveur.
  Le hasard passe par `src/core/rng.ts` (graine), pour que le serveur puisse rejouer et vérifier.
- **Équilibrage** : décision du propriétaire, **pas de simulation à chaque changement** pendant le travail sur
  l'interface et les fonctions. On met des valeurs raisonnables, et on fait **un grand réglage final avant la bêta**
  (`npm run simuler -- --calibrer`, `npm run combat`, `simulations/premiers-jours.ts`, puis `docs/simulations.md`).
  Ne lancer une simulation plus tôt que si le propriétaire le demande.
- **Univers** : Black Clover a seulement inspiré les TYPES de personnages (pas le style graphique, abandonné le 19/11/2026).
  Aucun nom, personnage, symbole ou histoire repris. Graphismes : faits par Claude, sans autre abonnement d’IA (choix du propriétaire).
- **Langues** : français et anglais dès le départ ; aucun texte écrit en dur dans le code de l'interface.
- **Supabase** : ne rien lire ni modifier sans l'accord explicite du propriétaire, ne jamais lui demander de
  clé dans la conversation. Depuis le 28/11 : un **compte dédié au jeu**, projet « Fuze Arena - Hero Battle »
  (`fervxczzgbbyawaqzrxj`, Irlande), joint par l'API (`api.supabase.com`) avec un jeton rangé dans les secrets réseau
  de l'environnement cloud (pas par le connecteur, qui est l'ancien compte : n'y plus rien toucher pour le jeu) ;
  état et suite : `docs/connexion-comptes.md` §2.1 ; tables dans `supabase/migrations/`.
- Code en anglais (noms de variables), commentaires et textes pour le propriétaire en français.
