> **COPIE DE LECTURE du 29/11/2026, PAS LA RÉFÉRENCE.** Le cahier vivant est sur claude.ai :
> https://claude.ai/artifact/EBxryovSeVavxCCEd4koMv (à lire et modifier avec les outils de documents Claude).
> Cette copie est là pour une conversation qui n'aurait pas ces outils (cloud). **Elle est en retard sur le jeu** :
> la revue du 29/11 y a relevé 25 écarts, dont 19 où elle dit le contraire du jeu (liste : `docs/revue-2026-11-29.md`,
> section « Cahier de conception »). En cas de désaccord, **c'est le jeu et `CLAUDE.md` qui ont raison**, jamais cette
> copie : ne pas « corriger » le jeu pour le ramener au cahier.

# Fuze Arena – Hero Battle : cahier de conception

19/11/2026 · le propriétaire

## Vision

Fuze Arena – Hero Battle (nom provisoire) est un jeu de héros automatique pour mobile, gratuit et grand public. On invoque des héros, on forme une équipe de 5 et on avance dans des centaines de combats qui se jouent seuls.

Sortie visée : App Store, puis Google Play. Jeux de référence : AFK Arena, Idle Heroes, Hero Wars.

Cinq piliers servent à trancher chaque décision :

1. **Compris tout de suite** : premier combat en moins de 30 secondes, aucune règle à lire.
2. **Jouable en 5 minutes** : chaque session courte rapporte quelque chose, et le jeu avance même quand on n'y joue pas.
3. **Progression rapide mais longue** : une petite victoire toutes les quelques minutes, et tout le jeu se termine en 6 à 7 mois pour un joueur régulier. Du contenu sera ajouté ensuite pour allonger la durée de vie.
4. **Addictif** : toujours un objectif à portée de main et une raison de revenir demain.
5. **Gratuit et juste** : un joueur qui ne paie jamais peut tout faire, simplement plus lentement.

## Univers

Un monde fantastique au style manga shōnen. Les dessins et les personnages s'inspirent de l'esprit de Black Clover, mais l'histoire, les noms et les héros sont entièrement inventés.

**Règle importante :** on s'inspire du style de dessin et de l'ambiance, sans reprendre aucun nom, personnage, symbole ni histoire. Copier une œuvre protégée exposerait à un refus d'Apple et à des poursuites.

- **Les héros** viennent de tous les horizons : chevaliers, assassins, mages, démons, anges et figures de mythologie. Ils sont répartis en 6 factions (voir Héros).
- **Le joueur** forme sa section : un seul héros au départ, puis jusqu'à 5.
- **Les ennemis** : des créatures surgies d'une faille entre les mondes, des renégats et des royaumes rivaux.
- **Le ton** : amitié, rivalité, dépassement de soi, de l'humour entre les combats et des attaques très visuelles.

Vocabulaire du jeu : l'équipe du joueur est sa **section**, et le héros au centre est le **chef de section**.

## Boucle de jeu

Une session de 5 minutes doit toujours rapporter quelque chose, et le butin gagné pendant l'absence donne envie de revenir deux ou trois fois par jour.

**Une session de 5 minutes**

1. Récupérer le butin accumulé pendant l'absence (il s'arrête de monter après 12 heures).
2. Lancer quelques combats de campagne.
3. Monter un héros de niveau, ou en fusionner un.
4. Faire ses invocations.
5. Valider les quêtes du jour, puis fermer.

**Chaque jour** : 2 à 3 sessions, les donjons du jour, les combats d'arène, le boss du jour, les missions, le boss de guilde et la récompense de connexion.

**Chaque semaine** : le classement d'arène et le boss de guilde se terminent, les quêtes de la semaine et les boutiques se renouvellent.

**Sur plusieurs semaines** : des événements limités et des saisons avec leur passe de récompenses.

## Combat et formation

Cinq héros (à gauche) affrontent cinq monstres (à droite), répartis sur trois postes. Le héros placé au centre devient chef de section et donne un bonus à toute l'équipe. Au début, la section n'a qu'un héros ; les autres places s'ouvrent en progressant.

&#91;embedded content: formation · 5 postes, 1 chef de section\]

**Les postes**

- **Défense** (2 places, devant) : reçoivent les coups en premier. Idéal pour les protecteurs.
- **Centre** (1 place) : le chef de section.
- **Attaque** (2 places, derrière) : font les dégâts, plus à l'abri.
- Tout héros peut aller à tout poste, sans bonus de poste : un attaquant placé devant se fait vite battre, et le joueur le comprend seul.

**Le chef de section**

- Chaque héros possède un talent de chef, actif seulement au centre. Exemples : +10 % de points de vie pour l'équipe, jauges qui démarrent à moitié pleines, +15 % de dégâts pour les héros de la même faction.
- Plus le héros est rare et étoilé, plus son talent est fort.
- Si le chef tombe, le bonus disparaît : il faut le protéger. Certains ennemis visent le chef en priorité.

**Attaques et compétences**

- Une attaque de base, lancée automatiquement.
- Une jauge d'énergie qui se remplit en frappant et en recevant des coups. Pleine, elle déclenche la compétence spéciale.
- Des pouvoirs passifs débloqués avec les étoiles.

**Mode auto et mode manuel**

- En bas de l'écran, les 5 portraits des héros. Un portrait brille quand sa compétence est prête : on le touche pour la lancer.
- Le bouton AUTO lance les compétences dès qu'elles sont prêtes. Le choix est mémorisé.
- Le manuel donne un petit avantage (étourdir, puis frapper fort au bon moment), mais l'auto suffit pour progresser. Celui qui joue 5 minutes n'est pas pénalisé.
- La défense d'arène se joue toujours en auto.

**Rythme**

- Un combat dure 20 à 40 secondes à vitesse normale, avec des vitesses ×2 et ×3. En ×2, écran de victoire compris, il faut rester autour de 20 secondes : c'est ce qu'exige le rythme visé. Un niveau déjà gagné peut être passé.
- En campagne : 1 à 3 vagues de monstres par niveau, et un boss en fin de chapitre.

## Héros

Chaque héros a une rareté, une faction, un élément et un rôle. On le fait progresser par niveaux et par étoiles. 72 héros au lancement (6 factions × 12 : 2 Communs, 3 Rares, 4 Épiques, 3 Légendaires), puis de nouveaux héros avec les mises à jour.

**Raretés** (proposées, à valider)

| Rareté | Couleur | Naît à | Monte jusqu'à | Usage |
| --- | --- | --- | --- | --- |
| Commun | gris | ★1 | ★3 | nourrir les fusions |
| Rare | bleu | ★2 | ★4 | début de jeu, fusions |
| Épique | violet | ★3 | ★5 jaune | le cœur des premières semaines, puis nourriture des étoiles rouges |
| Légendaire | or | ★4 | ★5 rouge | les héros forts du milieu et de la fin de jeu |
| Mythique | rouge | par éveil | nouveaux paliers ajoutés plus tard | la vraie fin de jeu : un Légendaire ★5 rouge éveillé (nouvelle apparence, compétence améliorée) |

**Camps** : supprimés le 19/11/2026. La fusion demande des héros du même élément, et le bonus d'équipe vient des éléments (voir Base des héros).

**Les 4 éléments** : Eau bat Feu, Feu bat Vent, Vent bat Terre, Terre bat Eau. L'élément avantagé fait plus de dégâts.

**Rôles** : Protecteur, Guerrier, Tireur, Assassin, Soigneur, Soutien (détails dans Base des héros).

**Compétences d'un héros**

- une attaque de base ;
- une compétence spéciale (jauge d'énergie) ;
- 1 à 3 pouvoirs passifs débloqués avec les étoiles ;
- un talent de chef, actif s'il est au centre.

**Étoiles** : ★1 à ★5 jaunes, puis ★1 à ★5 rouges, puis d'autres paliers ajoutés par les mises à jour. Chaque étoile donne un gros gain de force et souvent un nouveau pouvoir. Le jeu est construit pour pouvoir ajouter des paliers sans rien casser.

**Fusion** (validée). Elle reprend ce qui marche dans AFK Arena et Idle Heroes : des copies du même héros plus des héros de la même faction. Les fragments viennent de Hero Wars.

- **Bas de l'échelle (Commun, Rare)** : 3 héros identiques, aux mêmes étoiles, donnent ce héros avec 1 étoile de plus.
- **Haut de l'échelle (Épique, Légendaire)** : pour monter d'une étoile, on sacrifie des copies du même héros et des héros de la même faction.

&#91;embedded content: fusion · jusqu'où monte chaque rareté, et le coût de chaque étoile\]

| Passage | Copies du même héros | Héros sacrifiés de la même faction |
| --- | --- | --- |
| ★3 → ★4 | 1 | 2 héros ★3 |
| ★4 → ★5 | 1 | 2 héros ★4 |
| ★5 → ★1 rouge (Légendaire seulement) | 1 | 3 héros ★5 |
| ★1 → ★2 rouge | 1 | 3 héros ★5 |
| ★2 → ★3 rouge | 2 | 4 héros ★5 |
| ★3 → ★4 rouge | 2 | 4 héros ★5 |
| ★4 → ★5 rouge | 3 | 5 héros ★5 |
| ★5 rouge → Mythique (éveil) | 2 | aucun, mais 600 Cristaux d'éveil gagnés en fin de jeu |

Une copie est le héros tel qu'il sort de l'invocation. Les coûts des étoiles rouges ont été réglés par les simulations, avec 72 héros et un jeu complet en 6 à 7 mois.

- **Fragments** : 50 fragments d'un héros valent 1 copie. On les trouve dans les boutiques et les événements, pour viser le héros qu'on veut.
- **Héros jokers** : des cartes « héros ★4 ou ★5 de telle faction », gagnées en récompense, qui remplacent un héros sacrifié.
- **Rien n'est perdu** : les niveaux et l'équipement des héros sacrifiés sont rendus en totalité.
- **Bouton « Tout fusionner »** : il fait toutes les fusions simples d'un coup.
- **Réinitialiser** un héros rend ses ressources. Le joueur n'a jamais peur de se tromper.

Avec ces règles, chaque invocation sert : un doublon fait monter un héros, et un héros faible nourrit un héros fort.

**Invocations**

- **Invocation normale** (parchemins ou gemmes) : Commun 45 %, Rare 35 %, Épique 16,5 %, Légendaire 3,5 %. Un Légendaire est garanti au plus tard à la 40e invocation. Un joueur régulier qui ne paie pas en fait environ 7 par jour (quêtes, gemmes, pub), plus 5 par chapitre terminé.
- **Invocation simple** (ajoutée après les simulations) : seulement des Communs (60 %) et des Rares (40 %). Elle se gagne en jouant, environ 12 par jour, et n'est jamais vendue. Elle fournit de quoi nourrir les fusions.
- **Fragments** : environ 20 par jour dans les boutiques, soit une copie du Légendaire choisi tous les 2 ou 3 jours.
- **Héros jokers ★5** : un tous les 15 jours à partir du jour 30 (tour, événements).

## Base des héros et des équipements

Les 72 héros sont construits comme des **gabarits** (rareté × élément × rôle × variante), tous réglés avant tout habillage : on posera ensuite sur chacun un nom, une histoire et un dessin. Validé le 19/11/2026, en place dans le jeu (version de test).

**Par élément, 18 héros** : 3 Communs, 4 Rares, 6 Épiques, 5 Légendaires ; chaque rôle 3 fois ; 6 chefs de section (1 héros sur 3, 24 en tout).

**Les 8 statistiques**

| Statistique | Effet |
| --- | --- |
| PV | Points de vie |
| ATQ | Force des coups et des soins |
| DÉF | Réduit les dégâts reçus |
| Vitesse | Fréquence des attaques normales |
| Critique | Chance de coup critique |
| Dégâts critiques | Force d'un coup critique (+50 % de base) |
| Esquive | Chance d'éviter un coup |
| Ténacité | Réduit la chance des malus de réussir (étourdissement, silence, poison…) |

**Progression** (inchangée) : chaque niveau ajoute 12 % de la force de base, les étoiles multiplient (×1 à ★1, ×7 au Mythique), le niveau maximum vaut 20 par étoile. Critique, Esquive et Ténacité ne montent pas avec le niveau : elles viennent du rôle, des passifs et de l'équipement.

### Les 6 rôles

Statistiques de départ (niveau 1, ★1, Épique). Rareté : PV, ATQ et DÉF ×0,9 (Commun), ×0,95 (Rare), ×1 (Épique), ×1,08 (Légendaire). Élément : Feu +5 % ATQ, Eau +5 % PV, Vent +5 % Vitesse, Terre +10 % DÉF.

| Rôle | Place | PV | ATQ | DÉF | Vitesse | Critique | Dég. crit. | Esquive | Ténacité | Particularité |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Protecteur | devant | 1000 | 45 | 60 | 83 | 5 % | +50 % | 2 % | 20 % | encaisse, protège, provoque |
| Guerrier | devant | 780 | 80 | 40 | 91 | 8 % | +50 % | 3 % | 10 % | dégâts au corps à corps, vol de vie |
| Tireur | derrière | 540 | 86 | 22 | 71 | 10 % | +60 % | 3 % | 5 % | dégâts à distance, souvent de zone |
| Assassin | derrière | 560 | 92 | 24 | 111 | 18 % | +70 % | 10 % | 5 % | son attaque normale vise l'arrière |
| Soigneur | derrière | 600 | 52 | 26 | 71 | 5 % | +50 % | 3 % | 10 % | soins, réanimation (Légendaire) |
| Soutien | derrière | 680 | 60 | 32 | 77 | 5 % | +50 % | 5 % | 15 % | bonus d'équipe, malus, contrôle |

Force des compétences selon la rareté : ×1 (Commun), ×1,05 (Rare), ×1,12 (Épique), ×1,22 (Légendaire). Chaque rôle a 3 variantes de compétence ; les 72 gabarits les répartissent pour que deux héros du même élément ne se ressemblent pas.

### Compétences, passifs et chefs

Chaque héros a une **attaque normale**, une **compétence** (jauge pleine, bouton manuel ou AUTO), **2 passifs** et, pour 1 héros sur 3, un **talent de chef**. Tout est écrit comme une liste d'effets pris dans la bibliothèque ci-dessous ; les textes du jeu sont fabriqués à partir de ces effets.

| Famille | Effets |
| --- | --- |
| Dégâts | sur un ennemi de l'avant, toute la ligne de l'avant, un ennemi de l'arrière, toute la ligne de l'arrière, tous, 3 au hasard, le plus affaibli, le plus fort ; bonus « coup de grâce » sous 50 % de PV ; vol de vie |
| Dégâts dans le temps | brûlure (selon l'ATQ du lanceur), poison (selon les PV de la cible), saignement (plus fort si la cible attaque), chaque seconde |
| Soins | soin, soin en % des PV, régénération, bouclier, réanimation |
| Contrôle | étourdissement, silence (pas de compétence), ralentissement, provocation (les ennemis le visent) |
| Bonus et malus | ATQ, DÉF, Vitesse, Critique (pour un temps) |
| Énergie | en donner à ses alliés, en retirer |
| Autres | retirer les malus, riposte |

**Passifs** : le 1er se débloque à ★3 (il dépend du rôle), le 2e à ★5 (il dépend de la variante). Un Commun (★3 max) et un Rare (★4 max) n'ont donc que le 1er. Un passif est soit un bonus permanent (pour soi ou toute l'équipe), soit des effets déclenchés : au début du combat, en attaquant, quand il est touché, après un ennemi vaincu, sous 50 % de PV (une fois), à la chute d'un allié.

**Éveil des Légendaires** : à ★10 (★5 rouge), la compétence gagne +25 % de force.

**Chefs de section** : 24 héros (par élément : 1 Rare, 2 Épiques, 3 Légendaires). Le talent agit tant que le chef, placé au centre, est debout : DÉF (Protecteur), ATQ (Guerrier, Assassin), jauges remplies au départ (Tireur), soins (Soigneur), vitesse ou énergie (Soutien).

### Éléments

Eau bat Feu, Feu bat Vent, Vent bat Terre, Terre bat Eau : l'avantage donne **+30 % de dégâts**, sans malus dans l'autre sens. La fusion demande des héros **du même élément** (les camps sont supprimés).

Chaque élément ajoute sa touche aux compétences : Feu = brûlure, Eau = ralentissement (et régénération sur les soins), Vent = vitesse (et énergie sur les soins), Terre = DÉF de la cible réduite (et bouclier sur les soins).

| Bonus d'équipe (héros d'une section) | Effet |
| --- | --- |
| 3 du même élément | ATQ +10 % |
| 4 du même élément | ATQ et PV +15 % |
| 5 du même élément | ATQ et PV +20 % |
| Les 4 éléments réunis | Esquive et Ténacité +10 points |

### Équipements

Chaque emplacement donne sa propre statistique, en % de celle du héros. La rareté (6 : Gris à Rouge), le chapitre où l'objet est trouvé et le renforcement de l'emplacement (+1 à +10) en fixent la force.

| Emplacement | Statistique principale | Secondaires (dès Bleu) |
| --- | --- | --- |
| Arme | ATQ | Critique ; Dégâts critiques dès Or |
| Armure | PV | DÉF |
| Casque | DÉF | Ténacité |
| Bottes | Vitesse (×0,4) | Esquive |

**Panoplies** : dès Bleu, un objet appartient à une panoplie (au hasard ; la forge garde celle des objets fondus). 4 objets de la même panoplie portés ensemble donnent un bonus.

| Panoplie | Bonus à 4 pièces |
| --- | --- |
| Fureur | Dégâts critiques +25 % |
| Rempart | PV +12 % |
| Tempête | Vitesse +10 % |
| Vampire | Vol de vie 10 % |
| Garde | Ténacité +15 points |

Tous ces chiffres sont des valeurs de départ : ils seront revus au grand réglage avant la bêta.

## Les 72 héros (habillage provisoire)

Les 72 héros sont dessinés depuis le 20/11/2026, 18 par élément, chacun posé sur un gabarit de la base ci-dessus (rôle, rareté et chef ne changent pas). Les noms sont provisoires.

**Version 6 (20/11/2026)** : les 72 dessins ont été refaits un par un. Chaque héros a sa carrure, ses jambes, son visage et sa pose ; aucun ne part d'un autre (plus de « même héros d'une autre couleur »). Les têtes d'animaux ont la forme de leur espèce (dragon, requin, lionne, taureau, chacal, singe, aigle…), seul le corps reste humain. Quatre héros ont changé : l'Archer de cendre devient le Cracheur de feu, le Nain au bouclier le Nain des forges, le Chasseur à la sarbacane le Frondeur, et le Golem d'argile le Général d'argile (il faisait doublon avec le Golem de magma).

- **Style** : dessin par code, épuré : personnages petits à l'écran, peu de formes, un ou deux éléments forts par héros, regard dur. L'essai d'images par IA du 19/11/2026 n'a pas été retenu.
- **Inspirations** : mythologies et légendes du monde (Grèce, Scandinavie, Égypte, Japon, Chine, Inde, monde celte, Afrique, Amériques). Jamais le dessin d'un autre jeu, film ou manga.
- **Variété** : humains, bêtes et esprits, trois tailles (petit, normal, géant), silhouettes qui ne se répètent pas.
- **Où les voir** : [galerie sur le site de test](https://faxprodcontact-rgb.github.io/Fuze-Arena-Hero-Battle/apercu/heros.html) et [combats animés](https://faxprodcontact-rgb.github.io/Fuze-Arena-Hero-Battle/apercu/index.html). Ils ne sont pas encore branchés dans le vrai combat du jeu.

♛ = chef de section.

### Feu

| Nom provisoire | Rareté | Rôle | Inspiration |
| --- | --- | --- | --- |
| Garde-braise | Commun | Protecteur | hoplite, gardien du feu sacré |
| Forgeron | Commun | Guerrier | forgeron des dieux |
| Cracheur de feu | Commun | Tireur | saltimbanque cracheur de feu |
| Légionnaire de lave | Rare | Protecteur | légionnaire romain, bouclier d'obsidienne |
| Salamandre | Rare | Assassin | salamandre, esprit du feu |
| Vestale | Rare | Soigneur | prêtresse du foyer sacré (Vesta) |
| ♛ Chamane du volcan | Rare | Soutien | Pélé, déesse hawaïenne des volcans |
| ♛ Golem de magma | Épique | Protecteur | géant de pierre et de lave |
| Oni rouge | Épique | Guerrier | oni, ogre des légendes japonaises |
| Lancier-dragon | Épique | Tireur | artilleur à la lance de feu (Chine ancienne) |
| Kitsune | Épique | Assassin | renarde à plusieurs queues (Japon) |
| ♛ Prêtre du soleil | Épique | Soigneur | prêtre aztèque du dieu soleil |
| Djinn | Épique | Soutien | djinn des contes arabes |
| ♛ Surt | Légendaire | Guerrier | Surt, roi des géants de feu (Scandinavie) |
| ♛ Sekhmet | Légendaire | Tireur | Sekhmet, déesse lionne (Égypte) |
| Ifrit | Légendaire | Assassin | ifrit, démon de feu |
| Phénix | Légendaire | Soigneur | le phénix qui renaît de ses cendres |
| ♛ Amaterasu | Légendaire | Soutien | Amaterasu, déesse du soleil (Japon) |

### Vent

| Nom provisoire | Rareté | Rôle | Inspiration |
| --- | --- | --- | --- |
| Garde des cimes | Commun | Protecteur | montagnard gardien des cols |
| Pillard du nord | Commun | Guerrier | guerrier viking |
| Archer des steppes | Commun | Tireur | cavalier-archer des steppes |
| Chevalier-griffon | Rare | Protecteur | chevalier des cieux |
| Ombre du vent | Rare | Assassin | shinobi au grand shuriken |
| Sylphe | Rare | Soigneur | sylphe, esprit de l'air |
| ♛ Barde des tempêtes | Rare | Soutien | Orphée, le musicien des légendes grecques |
| ♛ Valkyrie | Épique | Protecteur | valkyrie, guerrière d'Odin |
| Tengu | Épique | Guerrier | tengu, démon-corbeau des montagnes (Japon) |
| Garuda | Épique | Tireur | Garuda, l'homme-aigle (Inde) |
| Kamaitachi | Épique | Assassin | kamaitachi, la belette aux faucilles (Japon) |
| ♛ Apsara | Épique | Soigneur | apsara, danseuse céleste (Inde) |
| Fūjin | Épique | Soutien | Fūjin, dieu du vent (Japon) |
| ♛ Roi singe | Légendaire | Guerrier | le Roi singe du Voyage en Occident (Chine) |
| ♛ Maître de la foudre | Légendaire | Tireur | Zeus, roi des dieux (Grèce) |
| Morrigane | Légendaire | Assassin | la Morrígan, déesse-corbeau (Irlande) |
| Séraphin | Légendaire | Soigneur | séraphin aux six ailes |
| ♛ Raijin | Légendaire | Soutien | Raijin, dieu du tonnerre (Japon) |

### Eau

| Nom provisoire | Rareté | Rôle | Inspiration |
| --- | --- | --- | --- |
| Garde-corail | Commun | Protecteur | soldat des récifs |
| Harponneur | Commun | Guerrier | pêcheur au harpon |
| Corsaire | Commun | Tireur | pirate des mers du sud |
| Kappa | Rare | Protecteur | kappa, génie des rivières (Japon) |
| Requin | Rare | Assassin | homme-requin des légendes du Pacifique |
| Naïade | Rare | Soigneur | naïade, nymphe des sources (Grèce) |
| ♛ Sirène | Rare | Soutien | sirène au chant envoûtant |
| ♛ Samouraï-crabe | Épique | Protecteur | crabes Heike, guerriers réincarnés (Japon) |
| Jötunn des glaces | Épique | Guerrier | géant du givre (mythologie nordique) |
| Chasseuse des glaces | Épique | Tireur | Sedna, déesse inuite de la mer |
| Roussalka | Épique | Assassin | roussalka, esprit des noyées (monde slave) |
| ♛ Mazu | Épique | Soigneur | Mazu, protectrice des marins (Chine) |
| Yuki-onna | Épique | Soutien | la femme des neiges (Japon) |
| ♛ Poséidon | Légendaire | Guerrier | Poséidon, dieu des mers (Grèce) |
| ♛ Skadi | Légendaire | Tireur | Skadi, chasseresse de l'hiver (Scandinavie) |
| Scylla | Légendaire | Assassin | Scylla, monstre du détroit (Grèce) |
| Mère des eaux | Légendaire | Soigneur | Yemoja, mère des eaux (Yoruba) |
| ♛ Roi dragon | Légendaire | Soutien | Ryūjin, roi dragon des mers (Japon) |

### Terre

| Nom provisoire | Rareté | Rôle | Inspiration |
| --- | --- | --- | --- |
| Nain des forges | Commun | Protecteur | nain forgeron des sagas nordiques |
| Satyre | Commun | Guerrier | satyre, compagnon des bois (Grèce) |
| Frondeur | Commun | Tireur | berger à la fronde (David, Proche-Orient) |
| Cyclope | Rare | Protecteur | cyclope, géant à l'œil unique (Grèce) |
| Homme-scorpion | Rare | Assassin | homme-scorpion, gardien du désert (Mésopotamie) |
| Dryade | Rare | Soigneur | dryade, nymphe des arbres (Grèce) |
| ♛ Druide | Rare | Soutien | druide des forêts celtes |
| ♛ Général d'argile | Épique | Protecteur | armée de terre cuite du Premier Empereur (Chine) |
| Minotaure | Épique | Guerrier | le Minotaure du labyrinthe (Crète) |
| Gorgone | Épique | Tireur | Méduse, la gorgone au regard de pierre (Grèce) |
| Anubis | Épique | Assassin | Anubis, gardien des morts (Égypte) |
| ♛ Isis | Épique | Soigneur | Isis, la magicienne aux ailes (Égypte) |
| Baron des ombres | Épique | Soutien | Baron Samedi, maître des cimetières (Haïti) |
| ♛ Héraclès | Légendaire | Guerrier | Héraclès et la peau du lion de Némée (Grèce) |
| ♛ Herne le Veneur | Légendaire | Tireur | Herne, le chasseur aux bois de cerf (Angleterre) |
| Arachné | Légendaire | Assassin | Arachné, la tisseuse changée en araignée (Grèce) |
| Gaïa | Légendaire | Soigneur | Gaïa, la Terre-mère (Grèce) |
| ♛ Roi des enfers | Légendaire | Soutien | Hadès, souverain du monde souterrain (Grèce) |

## Les monstres (12 familles de 6)

Dessinés le 20/11/2026. Décision : pas de famille vue partout (ni squelettes ni gobelins), plutôt de vraies créatures. Chaque famille a 6 monstres : un rapide et un costaud devant, un tireur et un lanceur de sorts (ou soigneur) derrière, une élite pour le milieu de chapitre et un boss pour la fin. Trois familles par élément, pour les 30 chapitres de la campagne, la tour, les donjons et le boss du jour.

| Élément | Famille | Rapide | Costaud | Tireur | Sorts | Élite | Boss |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Feu | La Parade des pétards | Pétard sauteur | Lion de papier | Singe artificier | Lanterne volante | Tambour géant | Dragon de parade |
| Feu | Les Fauves de cendre | Hyène | Phacochère | Serpent cracheur | Vautour | Lionne noire | Buffle de braise |
| Feu | Les Idoles d'airain | Chien de bronze | Taureau d'airain | Archer de bronze | Porteuse d'encens | Colosse | Grande Idole |
| Vent | Les Épouvantails | Girouette-coq | Épouvantail | Cerf-volant | Carillon | Faucheur de paille | Grand Moulin |
| Vent | La Ruche | Ouvrière | Soldat à dard | Cracheuse de cire | Nourrice | Frelon mercenaire | Reine |
| Vent | La Volière d'orage | Faucon | Marabout | Corbeau lanceur | Paon d'orage | Casoar | Oiseau-tonnerre |
| Eau | Les Abysses | Poisson-hache | Bernard-l'ermite au casque | Méduse | Baudroie à lanterne | Crabe-araignée | Calmar colossal |
| Eau | La Horde des glaces | Tigre à dents de sabre | Rhinocéros laineux | Narval | Harfang | Ours des cavernes | Mammouth |
| Eau | Le Bayou | Lézard basilic | Tortue-alligator | Poisson-archer | Feu follet | Silure géant | Vieux Crocodile |
| Terre | L'Échiquier | Cavalier | Tour | Pion lanceur | Fou | Dame | Roi |
| Terre | Les Cuirassés | Tatou | Scarabée-rhinocéros | Pangolin lanceur | Escargot de pierre | Tricératops | Ankylosaure |
| Terre | Les Ronciers | Renard de feuilles | Blaireau de mousse | Porc-épic d'épines | Phalène d'écorce | Mante-brindille | Grand Cerf des ronces |

À faire ensuite : brancher ces monstres dans le vrai jeu (campagne, tour, donjons) et leur donner leurs statistiques et compétences, au moment du grand réglage.

## Progression

Le joueur progresse sur plusieurs plans en même temps, pour avoir toujours une victoire proche. La courbe sera calculée par simulations avant d'écrire le jeu.

- **Niveau du compte** : monte avec les combats et débloque les modes de jeu.
- **Niveau des héros** : coûte de l'or et de l'essence. Le niveau maximum dépend des étoiles.
- **Étoiles** : par fusion (voir Héros).
- **Équipement** : 4 emplacements par héros, avec des raretés.
- **Campagne** : 1 200 niveaux au lancement (30 chapitres de 40 niveaux), finis en 6 à 7 mois par un joueur régulier, avec un boss à la fin de chaque chapitre.
- **Butin hors ligne** : il s'accumule jusqu'à 12 heures et grossit avec l'avancée dans la campagne. Avancer rapporte donc plus, même absent.

**Places de la section** : on commence avec 1 héros, au centre. Une nouvelle place s'ouvre à certains niveaux de campagne, jusqu'à 5 avant la fin du premier jour (paliers à régler).

**Rythme simulé** (72 héros) : le joueur régulier fait 360 niveaux la première semaine, 700 le premier mois, et finit la campagne vers le jour 212 (7 mois). Le joueur de 5 minutes par jour la finit environ 3 mois plus tard.

&#91;embedded content: simulations du 19/11/2026 · 30 joueurs par profil, 2 ans\]

**Étapes des étoiles** (jour médian simulé)

| Étape | Visé | Régulier | 5 minutes | Petit payeur |
| --- | --- | --- | --- | --- |
| Premier Légendaire | jour 1 | 1 | 3 | 0 |
| Premier héros ★5 | semaine 2 | 13 | 19 | 9 |
| Première étoile rouge | mois 2 | 45 | 51 | 41 |
| Section entière en étoiles rouges | mois 4 à 6 | 174 | 211 | 122 |
| Premier Mythique | mois 6 à 7 | 210 | 225 | 172 |
| Fin de la campagne | mois 6 à 7 | 212 | après 300 | 174 |
| Section entière Mythique | avec les mises à jour | après 300 | après 300 | après 300 |

Détails, limites et réglages : fichier docs/simulations.md du dépôt.

**Garde-fous**

- Jamais une journée sans progrès visible : bloqué en campagne, on avance dans la tour, les donjons, les missions ou le boss du jour.

## Modes de jeu

Campagne, tour et donjons ne suffisent pas seuls : les trois dépendent de la force de la même section, donc quand le joueur bloque, il bloque partout en même temps. Deux modes « jamais bloqués » sont ajoutés.

| Mode | Débloqué | Ce qu'on y gagne | Combien de fois |
| --- | --- | --- | --- |
| Campagne | dès le début | XP, or, butin hors ligne plus fort | sans limite |
| Quêtes | dès le début | gemmes, parchemins | chaque jour et chaque semaine |
| Donjons du jour | chapitre 2 | or, XP ou matériaux selon le jour | 2 à 3 entrées par jour |
| Tour des Épreuves | chapitre 2 | essence, parchemins aux paliers | sans limite, de plus en plus dur |
| Missions | chapitre 2 | butin varié au retour des héros | on envoie les héros inutilisés en mission pour quelques heures |
| Boss du jour | chapitre 3 | récompense selon les dégâts faits, jamais d'échec | 1 à 2 attaques par jour |
| Arène | chapitre 3 | jetons d'arène, gemmes selon le rang | 5 combats gratuits par jour, classement chaque semaine |
| Boss de guilde | en rejoignant une guilde | pièces de guilde, butin | 2 attaques par jour, score commun |
| Mode défense (tower defense, nom à trouver) | plus loin dans le jeu (palier à définir) | à définir | on place ses héros autour d'un chemin, puis les vagues passent seules |

- **Missions** : 10 secondes par jour, et elles rendent utiles tous les héros, pas seulement les 5 meilleurs.
- **Boss du jour** : on progresse toujours un peu, même bloqué en campagne.

**Plus tard**, avec les mises à jour :

- Expéditions sur une carte, qui demandent une vingtaine de héros.
- Événements limités, guerre entre guildes, saisons avec passe de récompenses.

## Monnaies

Huit monnaies, chacune avec une source claire et un usage clair. Elles apparaissent au fil du jeu, et chaque écran n'affiche que celles qui le concernent. Les noms définitifs suivront l'univers.

| Monnaie | Comment on la gagne | À quoi elle sert | Apparaît |
| --- | --- | --- | --- |
| Or | combats, butin hors ligne, donjon d'or | niveaux des héros, équipement | dès le début |
| Gemmes (monnaie précieuse) | quêtes, succès, arène, achats | invocations, boutiques, accélérer le butin | dès le début |
| Parchemins d'invocation | quêtes, tour, événements | invoquer des héros | dès le début |
| Essence | butin hors ligne, donjon d'essence | niveaux des héros | dès le début |
| Fragments de héros | boutiques, événements | obtenir un héros précis | chapitre 2 |
| Jetons d'arène | combats d'arène, rang de la semaine | boutique de l'arène | chapitre 3 |
| Pièces de guilde | boss de guilde, dons aux membres | boutique de la guilde | en rejoignant une guilde |
| Parchemins simples | butin hors ligne, quêtes (environ 12 par jour) | invocation simple (Communs et Rares) | dès le début |

## Social

Le jeu se joue seul, mais les autres joueurs sont partout : on les affronte, on les rejoint dans une guilde, on se compare dans les classements.

**Guildes**

- Jusqu'à 30 membres, un chef et des adjoints.
- Un niveau de guilde qui monte avec l'activité des membres.
- Un boss à battre ensemble chaque semaine, des dons entre membres et un tchat de guilde.

**Arène**

- Chacun choisit une section de défense. On attaque celle des autres même s'ils ne sont pas connectés.
- Les adversaires proposés ont un rang proche du sien.
- Le serveur vérifie chaque combat (pas de triche possible).
- Récompenses chaque jour et chaque semaine selon le rang.

**Classements** : campagne, tour, puissance de la section, arène, guildes.

**Monde unique avec des ligues** (proposé) : tous les joueurs sont dans le même monde, mais l'arène est découpée en ligues (Bronze, Argent, Or…). Un débutant affronte donc des joueurs de son niveau.

**Tchat** : général (par langue) et de guilde, avec filtre de grossièretés, bouton signaler et bouton bloquer.

**Amis** : ajouter des amis et s'envoyer un petit cadeau chaque jour.

## Argent

Le jeu est gratuit. Il rapporte par des pubs que le joueur choisit de regarder et par des achats. Un joueur qui ne paie jamais peut tout faire, plus lentement.

**Pubs volontaires** (jamais imposées)

- Regarder une pub contre un bonus : double butin hors ligne, invocation gratuite du jour, coffre bonus.
- Limite de 5 à 10 pubs par jour.
- Un achat « sans pub » donne les bonus directement, sans regarder les pubs.

**Achats**

- Packs de gemmes.
- Offre de départ : un premier achat à petit prix, très avantageux.
- Carte mensuelle : des gemmes chaque jour pendant 30 jours.
- Passe de saison : une piste gratuite et une piste payante.
- Offres de progression, proposées à certains paliers et limitées dans le temps.
- Les prix seront fixés plus tard.

**Garde-fous**

- Les chances de chaque invocation sont affichées.
- Un héros Légendaire est garanti au bout d'un certain nombre d'invocations sans en avoir obtenu.
- Pas de pression agressive : le public inclut des jeunes joueurs.

## Prise en main

Le joueur se bat dans les 30 premières secondes et découvre une seule nouveauté à la fois. L'écran est vertical et se joue d'une seule main.

**Les premières minutes**

1. Une courte scène d'ouverture (10 secondes), puis directement un combat avec un seul héros.
2. Après la première victoire : une invocation guidée, avec un héros Épique garanti.
3. Quand la 2e place s'ouvre : un doigt montre où placer le nouveau héros.
4. Au premier retour dans le jeu : le butin gagné pendant l'absence s'affiche.

**Règles de clarté**

- L'écran principal a un grand bouton « Combattre ».
- Chaque fonction se débloque à son moment, montrée par un geste (un doigt qui pointe) plutôt que par un texte.
- Un point rouge signale toujours ce qu'il y a à faire.
- **Aucune phrase évidente** : pas de texte qui explique ce que tout le monde devine. Exemple à ne pas faire : « L'invocation sert à obtenir des héros plus forts » au-dessus du bouton d'invocation. Les écrans restent dégagés : un titre, des icônes, des chiffres.
- Les textes nécessaires sont courts.
- Langue : français ou anglais, au choix dans les réglages.

## Choix techniques

Le jeu est écrit avec les outils du web, puis emballé en vraie appli pour iPhone et Android. Le serveur Supabase décide de tout ce qui a de la valeur.

| Partie | Outil | Pourquoi |
| --- | --- | --- |
| Le jeu | TypeScript + Phaser | Phaser est un moteur de jeu 2D. TypeScript, c'est du JavaScript qui repère beaucoup d'erreurs avant qu'elles n'arrivent chez les joueurs. |
| L'appli | Capacitor | Emballe le jeu pour l'App Store et Google Play, avec un seul code. |
| Le serveur | Supabase | Comptes, sauvegardes, classements, tchat. Déjà connu, gratuit pour commencer. |
| Les achats | RevenueCat | Gère les achats Apple et Google au même endroit. |
| Les pubs | AdMob (Google) | La référence pour les pubs récompensées. |
| Les statistiques | à choisir | Savoir quand et où les joueurs arrêtent. |
| Les notifications | à choisir | « Ton butin est plein », « le boss de guilde t'attend ». |

**Prévu dès le premier jour** (les leçons de Fuze Arena)

- **Le serveur est le juge** : invocations, achats, monnaies et récompenses sont décidés par le serveur, jamais par le téléphone.
- **Un seul moteur de combat**, utilisé par le téléphone et par le serveur. Le serveur peut ainsi rejouer un combat pour le vérifier.
- **Les réglages à part** (héros, niveaux, boutiques, événements) : on peut les changer sans publier une nouvelle version de l'appli.
- **La sauvegarde sur le serveur** : on commence en invité, puis on relie son compte Apple ou Google.
- **Du code rangé en petits fichiers par sujet**, avec des tests automatiques et un numéro de version qui change tout seul.
- **Trois lieux séparés** : l'atelier (développement), le site de test avec des bots, et le vrai jeu.
- **Français et anglais dès le départ**, au choix dans les réglages. Les textes sont séparés du code, ce qui permettra d'ajouter d'autres langues.

**Déjà prêt** : le compte développeur Apple et le dépôt GitHub Fuze-Arena-Hero-Battle.

**Il faudra** : ton Mac avec Xcode pour envoyer l'appli à Apple, et un projet Supabase pour ce jeu. Le serveur n'est utile qu'à partir de l'étape 3 (cœur du jeu) : le prototype s'en passe. Pour lui faire de la place, l'ancien Fuze Arena sera supprimé de Supabase et AVA sera gardé (voir Questions ouvertes).

## Obligations App Store et légales

Ces règles sont prévues dans la conception dès maintenant. Les ajouter à la fin coûterait cher, ou ferait refuser l'appli.

| Sujet | Ce qu'il faut | Pourquoi |
| --- | --- | --- |
| Comptes développeur | Apple : déjà fait (environ 99 € par an à renouveler). Google Play : 25 $ une seule fois | Obligatoire pour publier |
| Invocations | Afficher les chances de chaque tirage | Exigé par Apple et Google |
| Achats | Passer par Apple et Google, qui gardent une commission | 15 % sous 1 million de dollars de ventes par an, via leurs programmes pour petits développeurs (à demander) |
| Tchat | Filtre, bouton signaler, bouton bloquer | Exigé par Apple dès que des joueurs écrivent |
| Compte | Pouvoir supprimer son compte depuis l'appli | Exigé par Apple |
| Pubs | Demander l'accord du joueur (suivi publicitaire sur iPhone et consentement RGPD en Europe) | Loi européenne et règle Apple |
| Confidentialité | Politique de confidentialité, fiches « données collectées » des deux magasins, conditions d'utilisation | Obligatoire pour publier |
| Belgique | Les tirages payants y sont interdits : retirer le jeu de ce pays, ou y désactiver l'achat d'invocations | Loi belge |
| Encaisser l'argent | Un statut (micro-entreprise par exemple) et un compte bancaire | À voir avec un comptable |
| Âge | Une classification d'âge et des achats sans pression | Le public inclut des mineurs |

## Étapes de construction

On construit en 8 étapes, et chacune est testée avant de passer à la suivante. Deux contrôles peuvent faire revenir en arrière : si le prototype n'est pas amusant, on corrige le combat avant de construire le reste.

&#91;embedded content: étapes de construction · 8 étapes, 2 contrôles\]

Les durées seront estimées une fois le cahier validé.

## Questions ouvertes

- [ ] Le mode défense : son nom, ce qu'il rapporte et à quel moment il se débloque
- [ ] Le nom du monde, les noms définitifs des 6 factions et la liste des 72 héros
- [ ] Les paliers d'ouverture des places de la section
- [ ] Le nom définitif du jeu, et vérifier qu'il est libre (marque déposée, App Store)
- [ ] Android en même temps que l'iPhone, ou après ?
- [ ] Le style graphique précis, dans l'esprit manga de Black Clover (à l'étape 4)
- [ ] Supprimer l'ancien Fuze Arena de Supabase (décidé, plus personne n'y joue) : au début de l'étape 3, après une sauvegarde par précaution. AVA est gardé.
- [ ] Le statut pour encaisser l'argent
- [ ] Le budget de départ (dessins, serveur, Google Play)
- [x] Règles de fusion validées
- [x] Modes : Missions, Boss du jour et mode défense (débloqué plus loin) dès la sortie
- [x] 4 éléments : Feu, Vent, Eau, Terre
- [x] Dépôt GitHub créé : Fuze-Arena-Hero-Battle
- [x] Compte développeur Apple
- [x] Langues : français et anglais, au choix dans les réglages
- [x] Pas de bonus de poste, pas de bonus de rattrapage
