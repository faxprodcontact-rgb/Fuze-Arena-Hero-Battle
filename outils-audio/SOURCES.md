# Sons et musiques — d'où ils viennent (29/11/2026)

Tout est gratuit et utilisable dans un jeu vendu (choix du propriétaire : « tout gratuit »). Les licences ont été lues
sur les pages officielles avant le téléchargement.

## Effets sonores (`sources/`, licence CC0 : domaine public, aucune mention obligatoire)

| Dossier | Pack | Auteur | Page |
|---|---|---|---|
| `kenney-interface/` | Interface Sounds | Kenney (kenney.nl) | https://opengameart.org/content/interface-sounds |
| `kenney-rpg/` | 50 RPG sound effects | Kenney (kenney.nl) | https://opengameart.org/content/50-rpg-sound-effects |
| `bart-ice/` | Ice spells | bart | https://opengameart.org/content/ice-spells |
| `jaggedstone-magic/` | Magic Spell SFX | JaggedStone | https://opengameart.org/content/magic-spell-sfx |

Les sorts de feu, de vent et de terre, les tirs, les carillons (niveau, victoire, défaite, Légendaire) sont fabriqués
par `fabrique_sons.py` (bruit filtré et cloches de synthèse) : aucune licence.

## Musiques (30/11, licence CC0 : domaine public, aucune mention obligatoire)

Fantaisie orchestrale (le propriétaire a écarté la « chill house » du 29/11) : 12 morceaux d'OpenGameArt proposés sur une
page d'écoute (https://claude.ai/artifact/BBzEz1EcrksUYwf84gXsGW), licence lue sur la page de chaque morceau ; choix du
propriétaire le 30/11 : accueil 1, menus 2, combat 2, événement 2.

| Fichier du jeu | Morceau | Auteur | Page | Fichier d'origine |
|---|---|---|---|---|
| `musique-accueil.mp3` | Medieval: The Bard's Tale (version boucle, sans fondu) | RandomMind | https://opengameart.org/content/medieval-the-bards-tale | `Loop_The_Bards_Tale.wav` |
| `musique-menus.mp3` | A New Town | cynicmusic (The Cynic Project, pixelsphere.org : mention de courtoisie demandée, pas obligatoire) | https://opengameart.org/content/a-new-town-rpg-theme | `025_A_New_Town.mp3` |
| `musique-combat.mp3` | Medieval: Battle | RandomMind | https://opengameart.org/content/medieval-battle | `battle_1.wav` |
| `musique-evenement.mp3` | Fantasy Choir 2 | César da Rocha (cesisco) | https://opengameart.org/content/fantasy-choir-3-orchestral-pieces | `FantasyChoir24bit.zip` (2e morceau) |

Les fichiers d'origine ne sont pas dans le dépôt : les retélécharger depuis ces pages, les nommer `accueil.*`, `menus.*`,
`combat.*`, `evenement.*` dans un dossier, puis `python3 outils-audio/fabrique_sons.py --musiques <dossier>` (-18 LUFS,
112 kbit/s ; fondu d'entrée et de sortie sauf pour les morceaux faits pour boucler, `SANS_FONDU`).

## Anciennes musiques (29/11, retirées le 30/11, licence Pixabay)


Gratuites, sans mention obligatoire, utilisables dans un jeu (y compris vendu) ; interdit : revendre ou distribuer le
morceau seul, tel quel. Zone grise : la publicité et les bandes-annonces (lire les conditions de Pixabay avant).
Résumé de la licence : https://pixabay.com/service/license-summary/

| Fichier du jeu | Morceau | Auteur | Page |
|---|---|---|---|
| `musique-accueil.mp3` | Chill House | AlxNich | https://pixabay.com/music/soft-house-chill-house-634447/ |
| `musique-menus.mp3` | Ambient House | Kulakovka | https://pixabay.com/music/house-ambient-house-624653/ |
| `musique-combat.mp3` | House Lounge (faite par IA) | VelarioMusic | https://pixabay.com/music/house-house-lounge-592610/ |
| `musique-evenement.mp3` | Deep House Sunset (faite par IA) | sunset-house-grooves | https://pixabay.com/music/soft-house-deep-house-sunset-538759/ |

Les MP3 d'origine (256 kbit/s, 5 à 6 Mo) ne sont pas dans le dépôt : les retélécharger depuis ces pages pour refaire
les fichiers du jeu (`python3 outils-audio/fabrique_sons.py --musiques <dossier des MP3>`).
