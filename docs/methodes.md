# Méthodes de travail (pour toute conversation, sur le Mac ou dans le cloud)

Écrit le 29/11/2026 au soir, avant le passage à une conversation dans le cloud : tout ce qui n'était que dans la
conversation ou sur le Mac du propriétaire. À lire avec `CLAUDE.md` (règles du projet) et `docs/reprise.md` (où on en
est, décisions, reste à faire).

## Le propriétaire

- Tout en **français**, y compris les récapitulatifs, les boutons et les questions ; simplement, sans jargon. Il ne code
  pas : ne jamais lui demander de modifier du code à la main. Il vérifie lui-même sur son téléphone et dit ce qu'il faut
  reprendre.
- On publie seulement quand il le dit (« Oui, publie »). Aucun envoi TestFlight ni Android avant l'acceptation de la
  première version par Apple (`CLAUDE.md`).
- La règle d'« économie de crédits » est **retirée** (29/11) : sous-agents et relecteurs indépendants sont permis.
- Supabase : rien lire ni modifier sans son accord explicite (`CLAUDE.md`).

## Outils installés sur le Mac du propriétaire (peut-être absents dans le cloud)

Ils s'utilisent sur demande : quand une tâche s'y prête, le proposer en une ligne et attendre son accord.

- **superpowers** (skills `superpowers:*`) : réfléchir avant de construire, plan écrit, tests d'abord, débogage méthodique,
  relecture du code. Utilisé le 29/11 ainsi : plan dans `docs/superpowers/plans/`, réalisation tâche par tâche avec un
  test qui échoue d'abord, carnet de suivi dans `.superpowers/sdd/<plan>/progress.md` (ignoré par Git, les décisions prises
  en route sont recopiées dans le plan), puis un relecteur indépendant sur l'ensemble.
- **egm** (skills `egm:*`) : faire relire un document de conception par des relecteurs « regard neuf » (5 relecteurs sur
  le cahier le 29/11).
- **unslop** (skill `unslop:unslop`) : rendre plus soignée une interface qui fait « générée par IA » (passé sur les écrans
  le 29/11).
- **easel** : graphiques (chiffres de l'équilibrage le 29/11).
- **agency-agents** : environ 280 fiches de rôles experts (marketing, design, produit…) dans un dossier du Mac, pas dans
  Git ; on lit la fiche voulue et on la donne comme consigne à un sous-agent.

## Vérifier dans le vrai jeu

- Jeu en local : `npm run dev -- --port 5173 --strictPort` (en arrière-plan).
- **Partie d'essai** : `npx tsx simulations/partie-essai.ts [jours]` → `public/_save-test.json` (ignoré par Git, nom
  « Testeur »). Dans la page : `fetch('/_save-test.json')` puis `localStorage.setItem('hero-battle-v2', texte)` et recharger.
  Mettre `settings.music` et `settings.sound` à `false` (le propriétaire entend la page d'essai, la musique tourne en
  boucle). Après : retirer la clé, effacer le fichier, arrêter le serveur.
- **Navigateur intégré de l'appli Claude (Mac)** : s'il est caché, la page ne fait qu'environ une image par seconde ; les
  combats durent alors plus d'une minute et les durées ne veulent rien dire (le recalage de taille de Phaser, toutes les
  0,5 s de jeu, paraît bloqué). Pour mesurer, utiliser l'outil ci-dessous.
- **Mesurer un combat** : `node simulations/mesure-combat.mjs [combats] [nom]` (jeu en local lancé, partie d'essai
  présente). Il lance son propre Chrome sans fenêtre (`CHROME=<chemin>` ailleurs que sur Mac ; dans le cloud, un Chromium
  installé par exemple avec `npx playwright install chromium`), joue le combat de campagne de la partie d'essai et donne la
  durée à l'écran, les tours des règles, les gestes, les erreurs de la page ; `CAPTURES=1` garde des images. Le combat est
  déterministe (même fichier = même graine) : **toujours comparer avant / après avec le même fichier**. Il se sert de
  `window.__game`, posé par `stage.ts` en local seulement.
  Chiffres du 29/11 (ancienne partie de 10 jours, campagne 14-2, 177 tours) : v0.82.0 33,0 s, v0.83.0 22,7 s. Avec la
  partie refaite le 29/11 au soir : victoire, 198 tours, 36,2 s en v0.83.0.

## Publier (détail)

1. `src/game/version.ts` ; `npx tsc --noEmit` ; `npm test` ; `npm run build`.
2. Une ligne dans `docs/journal.md` (en tête de la liste des versions) et « Version en ligne » dans `docs/reprise.md`.
3. Enregistrer (commit) et envoyer sur la branche **`claude/nifty-cori-j7efrw`** : le workflow « Site de test » met le jeu
   en ligne (vérifier `gh run list --branch claude/nifty-cori-j7efrw -L 2`, puis que le fichier `assets/index-*.js` du site
   contient le nouveau numéro de version).
4. **Copie claude.ai** (https://claude.ai/artifact/EigGhykFPgfeb7L1UoYfDX, avec l'outil Artifact) :
   - la page = `dist/index.html` où la ligne `<link rel="stylesheet" crossorigin href="./assets/index-XXXX.css">` est
     retirée et le contenu de ce fichier CSS mis dans `<style>…</style>` juste après la ligne
     `<link rel="apple-touch-icon" …>` ;
   - lister les fichiers publiés (action `list`, `scope: "files"`) et comparer les `assets/*.js` avec `dist/assets/` :
     envoyer les nouveaux (`files` : `"assets/x.js": "dist/assets/x.js"`), retirer les anciens (`null`), plus
     `version.json` et les images ou sons modifiés ;
   - **511 fichiers au plus** : n'y sont pas `art/vecto/repos/` (le jeu montre alors l'image fixe), les pages légales
     `*.html`, `icone-512/1024.png` ; depuis la v0.85.1 les 4 musiques y sont (511 fichiers, la limite : un fichier de plus demande d’en retirer un) ;
   - noter le numéro de version de la copie dans `docs/reprise.md`, enregistrer, envoyer.

## Leçons Phaser (moteur de combat unique, 29/11)

- La clé d'une scène est celle de son constructeur (`super('battle')`) : celle passée à `scene.add` est ignorée.
- Pendant une image Phaser (`scene.isProcessing`), ajouter ou retirer une scène est mis en attente, et les ajouts passent
  avant les retraits (« duplicate key ») : `stage.ts` agit toujours hors d'une image (`whenFree`).
- `scene.start` sur une scène existante ne remet pas ses champs à zéro, et une scène encore en chargement ignore les
  nouvelles données : `stage.ts` met une scène neuve à chaque écran.
- Changer le mode d'échelle : aussi `scale.displaySize.setAspectMode` ; `setGameSize` redimensionne ; Phaser revérifie la
  taille du cadre toutes les 0,5 s de jeu.
- `game.isBooted` est vrai avant que les dessins de base soient prêts ; attendre `READY` (puis un `setTimeout`).
- Les dessins propres à un combat se chargent par `needImage` (`texture-budget.ts`), sinon le plafond de 64 Mo peut les
  retirer pendant qu'ils sont affichés.

## Ce qui n'existe que sur le Mac

- Les sons bruts téléchargés le 29/11 (musiques Pixabay d'origine) étaient dans un dossier temporaire : pour refaire les
  musiques, les retélécharger depuis les pages de `outils-audio/SOURCES.md`. Les sons libres utilisés par
  `fabrique_sons.py` sont dans `outils-audio/sources/` (dans Git).
- Les rappels programmés arrivent dans l'ancienne conversation du Mac (`docs/reprise.md`).
- Le simulateur iPhone et le navigateur intégré de l'appli Claude ne marchent que sur le Mac.
