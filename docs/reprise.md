# Reprise — où on en est (29/11/2026 au soir, passage à une conversation dans le cloud)

À lire en premier dans une nouvelle conversation (avec `CLAUDE.md`). Détail de chaque version : `docs/journal.md`.

## Reprendre dans le cloud (29/11 au soir)

- Travailler sur la branche **`claude/nifty-cori-j7efrw`** (tout y est envoyé ; `main` ne porte que les workflows).
- Lire, dans l'ordre : `CLAUDE.md`, ce fichier (décisions du propriétaire et « Reste à faire » plus bas),
  `docs/methodes.md` (le propriétaire, ses outils, vérifier et mesurer, publier en détail, leçons Phaser).
- Vérifier au début : quels plugins existent dans le cloud (superpowers, egm, unslop, easel étaient installés sur le Mac) ;
  si un Chrome / Chromium est disponible pour `simulations/mesure-combat.mjs` ; le jeton Supabase est dans les secrets de
  l'environnement cloud (`docs/connexion-comptes.md` §2.1 ; rien toucher sans l'accord du propriétaire).
- Plus pressé : la suppression complète du compte côté serveur (exigée par Apple ; première version acceptée le 30/11,
  v0.84.0 envoyée sur TestFlight le 30/11, envoi n°6), avec l'accord du propriétaire pour toucher à Supabase.
- Les deux relectures indépendantes du 29/11 (moteur unique, combats courts) sont faites et corrigées en v0.83.0 ; ce qui
  reste d'elles est noté à la fin des deux plans (`docs/superpowers/plans/`).

## Version en ligne : v0.85.2

- **v0.84.0** (nuit du 29 au 30/11, tout ce qui avait été validé l'après-midi) : sortie de secours du tutoriel (15 s) ;
  Colisée retiré (insignes rendus en jetons d'arène par courrier) ; tchat à phrases toutes faites et autocollants ;
  défaite qui montre sa cause (signe + bouton « Corriger ») ; un nouveau portail et une nouvelle zone d'Événement tous
  les 14 jours ; spéciales plus fluides (une planche par spéciale, 12-14 images/s, chargée juste avant le sort) ; les 7
  attaques coupées et le rayon d'Ophira corrigés ; suppression complète du compte PRÉPARÉE (pas installée sur le serveur) ;
  28 suggestions dans le cahier de conception. Détail : `docs/journal.md`, ligne v0.84.0.

- **v0.83.0** (29/11) : combats courts et coups forts (deux attaques en retard montrées en un seul coup, règles qui
  n'attendent plus l'écran tant que chacun a de la place : le même combat passe de 33,0 à 23,8 s à l'écran) ; moteur
  unique corrigé après une relecture indépendante (dessins notés à chaque écran, jeu qui repart après une erreur).

- **v0.82.0** (29/11) : moteur de combat unique (un seul jeu Phaser pour toute l'appli, `src/game/stage.ts` ; dessins
  gardés d'un combat à l'autre sous un plafond de 64 Mo, `texture-budget.ts`). À essayer sur un vrai iPhone (plantages).
  Règle d'économie de crédits retirée de `CLAUDE.md` (demande du propriétaire).

- **v0.81.1** (29/11) : sons retouchés après écoute (attaques plus douces et variées, apparition des héros, bruitages
  moins forts, musique et bruitages à couper depuis le menu pause).

- **v0.81.0** (29/11) : sons et musique (4 musiques chill house Pixabay, 27 effets ; `src/game/audio.ts`, `outils-audio/`).
  À faire écouter au propriétaire. Licences : `outils-audio/SOURCES.md`.

- **v0.80.3** (29/11) : revue complète et corrections (sauvegarde en ligne, connexion, version minimum, favori de la liste
  de vœux, copie de secours, écrans). Rapport et décisions du propriétaire : https://claude.ai/artifact/7yfjBYX7RUkG2NZtVE7Eze ;
  détail : `docs/journal.md`, ligne v0.80.3. Première version acceptée par Apple le 30/11 : envois TestFlight sur demande du propriétaire.

- **v0.80.0** (29/11) : liste de vœux (portail normal), aide discrète en cas de blocage (jamais affichée), combats à la
  vitesse d'avant mais coups plus forts (vie ×0,62) et déplacements cohérents, campagne recalée (fin vers le jour 171),
  puissance conseillée mesurée. Détail : `docs/journal.md`, ligne v0.80.0.
- Contrôle complet (v0.79.1) : `simulations/joueur-fou.ts` (+ test) ; outil `simulations/puissance-conseillee.ts`.

- **v0.79.0** (29/11, travail de nuit demandé par le propriétaire) : combats bien plus courts (tous les coups en même
  temps, combats longs montrés plus vite, même difficulté) et tutoriel refait (bulle + main à chaque étape, tout le reste
  bloqué, impossible à passer). Détail : `docs/journal.md`, ligne v0.79.0. À faire vérifier par le propriétaire.
- v0.78.0 : sauvegarde en ligne, connexion dans les applications ; TestFlight et APK Android faits le 28/11.

- Site de test : https://faxprodcontact-rgb.github.io/Fuze-Arena-Hero-Battle/ (branche `claude/nifty-cori-j7efrw`).
- Copie claude.ai : https://claude.ai/artifact/EigGhykFPgfeb7L1UoYfDX (version 122 = v0.85.1, sans les planches de spéciales `*-s.webp` (le sort s'y joue avec les images de l'attaque), avec les effets et les 4 musiques (511 fichiers, la limite) ; sans les pages légales ni les grandes icônes des boutiques, limite de 511 fichiers).
- Tout ouvrir pour tester : `?tout=1` (rester ouvert sur le téléphone), `?tout=0` pour revenir au jeu normal.

## Fait pendant cette conversation (27-28/11)

1. **Mode Événement** (v0.71.0) et retouches de la fiche héros / liste des héros (v0.71.1).
2. **Grand équilibrage sur le vrai jeu** (v0.72-0.73) : 5 à 7 mois pour 3 × 20 min par jour, payeur ~2× plus vite ;
   ordre des régions vent → eau → terre → feu (×2), boss de fin de région seul ; déblocages des modes ; tutoriel qui
   commence SANS héros (premier tirage au hasard, cadeau de 10 invocations) ; 7e jour de connexion = Légendaire au choix ;
   avantage d'élément 20 % ; **héros joker** (golem de cristal, gagné au 20e niveau d'une zone d'Événement, sert
   seulement aux fusions). Outils : `simulations/vrai-jeu.ts`, `calibrer-vrai.ts`, `heros.ts` ; résultats dans
   `docs/simulations.md`.
3. **Icône de l'appli** = tête d'Elvyn (`refonte-graphique/ui-moderne/icone/icone.py`). Logo du chargement : le propriétaire
   a REFUSÉ la version « pierre et cristaux » ; on a seulement refait le ruban « HERO BATTLE » et les 2 épées.
4. **Sorts spéciaux** : plus spectaculaires (v0.74.0), puis style « pro » pour les 47 héros (v0.75.0, `heros/effets_pro.py`).
   Page pour les regarder tous : https://claude.ai/artifact/Wq21Hj6tnBR5yfCHzuXGAH (lecteur fait dans le brouillon).
5. **v0.76.0** :
   - contrôle automatique des combats (37 combats) → sorts et effets rentrés dans l'écran au bord (`keepInside()` de
     `hd-fight.ts`) ; tous les coups arrivent sur la bonne cible (11 corps à corps un peu à côté sur 926, à l'arrivée d'une vague) ;
   - **Colisée en 1 contre 1** : seuls les 2 combattants à l'écran, le suivant apparaît à la place du vaincu (lumière) ;
   - **coffre** de l'accueil plus net ; **invocation** : le portail ne bouge plus au lancement, une lumière monte dedans ;
   - **pages légales en ligne** (faites des textes du jeu `legal.ts` par `legal-pages.ts`) : `accueil.html` (présentation),
     `confidentialite.html`, `conditions.html`, `mentions.html` ; éditeur **Simon Ribic EI, nom commercial FAXSTUDIO**,
     SIRET 780 023 925 00032, Faulquemont (57380), contact faxprod.contact@gmail.com ; nom du jeu partout
     « Fuze Arena - Hero Battle » (tiret simple, comme chez Google).

## Serveur et connexion (28/11)

- **Supabase** : compte DÉDIÉ au jeu, projet « Fuze Arena - Hero Battle » (`fervxczzgbbyawaqzrxj`, Irlande), joint par
  l'API avec un jeton rangé dans les secrets réseau de l'environnement cloud (hôte `api.supabase.com`). Le connecteur
  Supabase de Claude = l'ANCIEN compte : ne plus y toucher pour le jeu. Tables `players` et `saves` (lecture de sa seule
  ligne, écritures plus tard par des fonctions du serveur) : `supabase/migrations/`. Toujours l'accord du propriétaire avant
  de modifier quoi que ce soit.
- **Google** : projet Google Cloud « Fuze Arena », application **publiée** (tout le monde peut se connecter), branchée dans
  Supabase. Reste : la **validation du branding** (nom + logo sur l'écran Google) : site validé dans la Search Console
  (fichier `public/google0490fdbb28a0109e.html`, à ne jamais supprimer), page d'accueil = `accueil.html` ; renvoyer la
  demande le 29/11 après 18 h (Centre de validation → « J'ai corrigé les problèmes »).
- **Apple** : Team ID `UKTZN6C893`, Key ID `ADJC2R5DVU`, App ID `com.fuzearena.herobattle`, Services ID
  `com.fuzearena.herobattle.web` (description « Fuze Arena - Hero Battle »), branchés dans Supabase. La **clé secrète**
  (fabriquée par une commande Terminal sur le Mac du propriétaire, à partir de `AuthKey_ADJC2R5DVU.p8` dans Téléchargements ;
  recette : demander à Claude, elle est dans la conversation du 28/11 et se refait facilement) **expire tous les 180 jours**
  (prochaine fois avant le 27/05/2027).
- **Connexion allumée** sur le site de test (valeurs publiques dans `.github/workflows/site-test.yml`) : Réglages (avatar)
  → Compte → logo Google ou Apple. À faire confirmer par le propriétaire : le retour dans le jeu après la connexion.
- Guide complet : `docs/connexion-comptes.md`.

## Rappels programmés (arrivent dans l'ancienne conversation)

- 29/11/2026 18 h : relancer la validation du branding Google (`trig_013g3HrEoXPyA9PpyB1ftqoH`).
- 13/05/2027 9 h : refaire la clé secrète Apple (`trig_01HdLFKh4cjd2YwgRyq8FEce`).
- Avril 2027 : Apple exigera le SDK iOS 27 (Xcode 27) pour tout envoi ; le workflow TestFlight prend « le Xcode le plus
  récent » de GitHub : vérifier qu'il est bien en Xcode 27 avant le premier envoi d'avril (avertissement vu à l'envoi n°6).

## Décisions du propriétaire (29/11, après la revue des 4 outils)

Rapport de la revue : https://claude.ai/artifact/7yfjBYX7RUkG2NZtVE7Eze (son tableau « Décisions » date d'avant ces réponses).

- **Ordre** : serveur (Supabase) avec le **social réel** (vrais amis, guilde, tchat) AVANT la bêta → **bêta fermée**
  (environ 20 testeurs, 1 mois, iPhone par TestFlight) → argent réel → lancement. Rien ne sera caché pendant la bêta.
- **Bêta** : la mesurer (une dizaine de moments comptés dans Supabase, erreurs du jeu, bouton « Donner mon avis ») ;
  parties de la bêta effacées au lancement, avec un cadeau de remerciement par le courrier, annoncé dès le début.
- **Arène et Colisée** : on garde l'**Arène**, le Colisée sera retiré (garder la clé de sauvegarde `defense`, dédommager
  les insignes par courrier).
- **Supabase payant** (≈ 25 $/mois) : plus tard.
- **Tutoriel** : ajouter une sortie de secours, seulement si le bouton visé a disparu depuis 15 s.
- **Tchat** : pas de texte libre, des phrases toutes faites et des autocollants.
- **Avec le serveur** : Internet obligatoire pour ce qui rapporte (invocations, achats, arène), même heure de changement
  de jour pour tous ; la campagne reste jouable hors ligne. Jeu hors ligne avec serveur juge : non.
- **Belgique** : retirer le jeu des magasins (tirages payants) — réglage de disponibilité dans App Store Connect et Google Play.
- **Clés** : ranger la clé Apple (.p8) et la clé Android dans un gestionnaire de mots de passe, avec une copie hors du
  Mac, et un rappel dans le calendrier avant le 27/05/2027 (à faire par le propriétaire).
- **Idées acceptées** : calendrier d'événements avec rotation automatique ; notifications « Ton butin est plein » ;
  la défaite qui montre sa cause (un signe muet et un bouton de correction, seulement les causes sûres) ; des sorts
  spéciaux plus fluides (une image par spéciale chargée juste avant, toutes les planches de combat à réexporter).
  « Combats courts et coups forts » : accepté et fait (v0.83.0).
- **Grand réglage avant la bêta** : régler tous les jours, pas seulement les 30 premiers.

## Reste à faire

1. **Suppression complète du compte** : tout est prêt dans le dépôt (`supabase/functions/delete-account/`, le jeu l'appelle
   déjà) ; reste à l'INSTALLER sur le serveur avec l'accord du propriétaire, plus deux secrets Apple
   (`docs/connexion-comptes.md` §6.1). Exigé par Apple.
2. **Cahier de conception** : 28 suggestions posées (une carte par écart, plus un résumé « Mise à jour du 29/11 » en
   haut) : au propriétaire de les accepter ou refuser une par une.
3. Notifications « Ton butin est plein » : après l'acceptation d'Apple. Puis le serveur et le social réel.
4. À essayer sur un vrai téléphone : connexion Android ; moteur unique et spéciales chargées juste avant (iPhone).
5. À faire par le propriétaire : Belgique (disponibilité dans les magasins), clés dans un gestionnaire de mots de passe.
