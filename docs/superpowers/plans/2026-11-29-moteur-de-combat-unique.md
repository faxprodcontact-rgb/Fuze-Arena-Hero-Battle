# Moteur de combat unique — plan de réalisation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** un seul `Phaser.Game` pour toute l'appli (accueil, combat, Colisée, aperçu des sorts), au lieu d'en créer et détruire un à chaque combat.

**Architecture:** un module `src/game/stage.ts` garde LE jeu : il déplace sa toile dans le cadre demandé, règle sa taille, arrête la scène précédente et lance la suivante (`show`). Les dessins restent en mémoire d'un combat à l'autre (plus de rechargement), sous un plafond : au-delà, les moins récemment vus sont retirés (`texture-budget.ts`, règle pure et testée). Les 4 lanceurs actuels (`runIdle`, `runBattle`, `runColiseumFight`, `runSkillPreview`) gardent leur signature : `scenes.ts` et l'interface ne changent pas.

**Tech Stack:** TypeScript, Phaser 3.90, Preact, Vitest.

**Spec:** demande du propriétaire du 29/11/2026 (« Un seul moteur de combat je suis d'accord »), idée n° 2 de la revue EGM
(https://claude.ai/artifact/7yfjBYX7RUkG2NZtVE7Eze, section « Idées pour aller plus loin ») : moins de plantages iPhone
(un contexte WebGL créé puis détruit 2 fois par combat, mal libéré par Safari), héros déjà vus non redécodés, mémoire
surveillée par un plafond.

## Global Constraints

- Un seul `Phaser.Game` à la fois, pour toute la durée de l'appli (règle de `CLAUDE.md` : iPhone Safari plante par manque de mémoire graphique).
- Largeur de jeu `W = 720` ; hauteurs : accueil `IDLE_H = 980` (ENVELOP, centré) ; combat et Colisée de `H = 1280` à `H_MAX = 1640` selon le cadre (FIT, centré horizontalement, fond `#150f36`) ; aperçu des sorts `SKILL_H = 470` (FIT, centré).
- Plafond de mémoire des dessins : `TEXTURE_BUDGET = 64 Mo` (une planche de personnage ≤ 4,2 Mo : 2048 × 512 × 4).
- Rien ne change pour le joueur : mêmes écrans, mêmes combats ; textes et règles intacts.
- Commentaires en français, noms en anglais (règle du projet).

## Review Focus

1. Quitter un combat avant que ses dessins soient chargés (scène arrêtée avant `create`) → l'écran suivant démarre normalement, rien ne reste figé.
2. Changer vite d'écran (accueil → fiche héros → retour) : l'arrêt tardif d'une ancienne scène ne doit jamais endormir la nouvelle (test de `Turns`, tâche 2).
3. Jeu passé à l'arrière-plan sur iPhone (contexte WebGL perdu puis rendu) → au retour, la scène se redessine (contrôle de la tâche 4).
4. Retour à l'accueil après un combat plus haut (1640) → l'accueil reprend sa taille 980 en ENVELOP, sans être étiré (contrôle de la tâche 4).
5. Plafond atteint pendant qu'un écran est affiché → jamais retirer un dessin de la scène affichée (test `keep` de `toEvict`, tâche 1).

---

### Task 1: La règle du plafond de mémoire (`texture-budget.ts`)

**Files:**
- Create: `src/game/texture-budget.ts`
- Test: `tests/moteur-unique.test.ts`

**Interfaces:**
- Produces: `TEXTURE_BUDGET: number` ; `interface TexInfo { key: string; bytes: number; lastUsed: number }` ; `isEvictable(key: string): boolean` ; `toEvict(textures: TexInfo[], keep: ReadonlySet<string>, budget?: number): string[]`

- [ ] **Step 1: Write the failing tests** (`tests/moteur-unique.test.ts`, bloc « plafond des dessins »)
  - `isEvictable` : vrai pour `hd-knights-8`, `hdfx-soin-eau`, `tete-angels-6`, `v-angels-6`, `vxf-kael`, `vxf-kael-anim` ; faux pour `icons`, `hd-glow`, `hd-shard-fire`, `hud-btn-galet`, `__DEFAULT`.
  - `toEvict` sous le plafond → `[]`.
  - Au-dessus : retire d'abord le plus petit `lastUsed`, et s'arrête dès que le total ≤ plafond (ex. 3 dessins de 30 Mo, plafond 64 Mo → un seul retiré, le plus ancien).
  - Jamais une clé de `keep`, même la plus ancienne ; jamais une clé non retirable (si on ne peut pas descendre sous le plafond, on retire ce qu'on peut et on s'arrête).
- [ ] **Step 2: Run** `npx vitest run tests/moteur-unique.test.ts` → FAIL (module absent).
- [ ] **Step 3: Implement** `src/game/texture-budget.ts` : préfixes retirables `hd-` (sauf `hd-glow` et `hd-shard-`), `hdfx-`, `tete-`, `v-`, `vxf-` ; tri par `lastUsed` croissant.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `git commit -m "Moteur unique : règle du plafond des dessins (texture-budget.ts)"`

### Task 2: Le jeu unique (`stage.ts`)

**Files:**
- Create: `src/game/stage.ts`
- Test: `tests/moteur-unique.test.ts` (bloc « tours de parole »)

**Interfaces:**
- Consumes: `toEvict`, `isEvictable`, `TEXTURE_BUDGET` (tâche 1).
- Produces:
  - `class Turns { begin(): number; isCurrent(id: number): boolean }` (pur, testé)
  - `type SceneKey = 'idle' | 'battle' | 'coliseum' | 'skill'`
  - `interface Frame { parent: HTMLElement; height: number; mode: 'fit' | 'envelop'; center: 'h' | 'both' }`
  - `show(frame: Frame, key: SceneKey, scene: new (...args: never[]) => Phaser.Scene, data: object): () => void`
  - `noteTextures(scene: Phaser.Scene, keys: readonly string[]): void`

- [ ] **Step 1: Write the failing test** : `Turns` — `const a = t.begin(); const b = t.begin();` → `isCurrent(a)` faux, `isCurrent(b)` vrai.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** `stage.ts` :
  - `show` crée le jeu la première fois (`transparent: true`, `banner: false`, `width: W`, `height: frame.height`, échelle du cadre, `scene: []`), ajoute la scène si absente (`game.scene.add(key, scene, false)`), arrête toutes les autres scènes (actives ou endormies), déplace la toile (`frame.parent.appendChild(game.canvas)`, `game.scale.parent = frame.parent`), règle `scaleMode` / `autoCenter` / `setGameSize(W, frame.height)`, `getParentBounds()`, `refresh()`, réveille la boucle (`game.loop.wake()`) et lance la scène (`game.scene.start(key, data)`).
  - L'arrêt rendu ne fait rien si un autre `show` a eu lieu depuis (`Turns`) ; sinon `game.scene.stop(key)` puis `game.loop.sleep()`.
  - `noteTextures` : date du jour pour ces clés (`Map<string, number>` interne), puis retire (`scene.textures.remove`) ce que `toEvict` désigne, en gardant ces clés ; taille d'un dessin = `source[0].width × height × 4`.
- [ ] **Step 4: Run** → PASS ; `npx tsc --noEmit` sans erreur.
- [ ] **Step 5: Commit** `git commit -m "Moteur unique : le jeu partagé (stage.ts)"`

### Task 3: Les 4 écrans passent par le jeu unique

**Files:**
- Modify: `src/game/idle-scene.ts` (`runIdle`), `src/game/battle-scene.ts` (`runBattle`, `create`), `src/game/coliseum-scene.ts` (`runColiseumFight`, `create`), `src/game/skill-scene.ts` (`runSkillPreview`), `src/game/fight-view.ts` (après `create` : `noteTextures`)
- Delete: `src/game/game-kill.ts`, `tests/arret-combat.test.ts` (plus aucun jeu n'est détruit)
- Modify: `CLAUDE.md` (règle « un seul `Phaser.Game` pour toute l'appli : `stage.ts` »), `docs/journal.md`

**Interfaces:**
- Consumes: `show`, `noteTextures`, `Frame` (tâche 2).
- Produces: `FightScene.textureKeys(): string[]` (protégé) = `hd-<id>` des combattants (`preloadUnits` + `charId`, seulement s'ils ont une planche) + `vxf-<fond>` et `vxf-<fond>-anim` du décor.

- [ ] **Step 1:** `runIdle` → `show({ parent, height: IDLE_H, mode: 'envelop', center: 'both' }, 'idle', IdleScene, { setup })` (supprimer `kept`, `onIdleRelease`).
- [ ] **Step 2:** `runBattle` / `runColiseumFight` → même calcul de hauteur qu'aujourd'hui (`H` à `H_MAX`), `mode: 'fit'`, `center: 'h'` ; `done` appelle le `done` reçu puis l'arrêt rendu par `show` ; `create()` de BattleScene et ColiseumScene : `this.cameras.main.setBackgroundColor('#150f36')` (le jeu est transparent) ; supprimer `releaseIdle` / `killGame`.
- [ ] **Step 3:** `runSkillPreview` → `show({ parent, height: SKILL_H, mode: 'fit', center: 'both' }, 'skill', SkillScene, { hero })`.
- [ ] **Step 4:** `FightScene` : à la fin de `create`, `noteTextures(this, this.textureKeys())`.
- [ ] **Step 5: Run** `npx tsc --noEmit`, `npm test`, `npm run build` → tout passe.
- [ ] **Step 6: Commit** `git commit -m "Moteur unique : accueil, combat, Colisée et aperçu sur un seul jeu"`

### Task 4: Contrôle dans le vrai jeu

**Files:** aucun (contrôle) ; noter le résultat dans `docs/journal.md`.

- [ ] **Step 1:** Dans le navigateur (390 × 844), compter les créations de contexte : avant tout, remplacer `HTMLCanvasElement.prototype.getContext` par une version qui compte `webgl`/`webgl2`. Parcours : accueil → combat → retour → fiche héros (aperçu d'un sort) → retour → Colisée → retour → 2 combats de plus. Attendu : **1** contexte, **1** toile dans la page, aucune erreur dans la console.
- [ ] **Step 2:** Après chaque retour à l'accueil : le combat de l'accueil s'affiche (pas d'accueil vide, bug de la v0.80.2), à la bonne taille (toile 720 × 980).
- [ ] **Step 3:** Mémoire : après 4 combats, la somme des dessins retirables ≤ 64 Mo + ceux de l'écran affiché.
- [ ] **Step 4:** Contexte perdu : `gl.getExtension('WEBGL_lose_context').loseContext()` puis `restoreContext()` 1 s plus tard → l'accueil se redessine.
- [ ] **Step 5:** Publier seulement si le propriétaire le demande (règle : site de test seulement, jamais TestFlight ni Android avant l'acceptation de la première version).

## Décisions prises pendant la réalisation (29/11)

Fait en v0.82.0. Chaque écart avec le plan ci-dessus, avec ce qu'il coûterait s'il était faux :

1. Le plafond ne compte que les dessins retirables (pas les pictos ni les boutons), comme le dit le contrôle de la tâche 4.
2. `Turns` est dans `src/game/turns.ts` (pur) : `stage.ts` charge Phaser, qui ne se charge pas dans les tests.
3. `Turns` a aussi `end(id)` et `none()` : l'arrêt d'un écran ferme son tour, un lancement encore en attente (jeu pas prêt)
   ne démarre plus après son arrêt.
4. `needImage(scene, clé, adresse)` et `noteTextures(scene)` sont dans `texture-budget.ts` au lieu de
   `FightScene.textureKeys()` : la liste prévue (`hd-` + `vxf-`) oubliait les têtes, faces et effets dont le combat affiché
   se sert ; les relever au chargement est complet, sans boucle d'import, et testable. `show` appelle `noteTextures` à
   l'événement CREATE de la scène.
5. Une scène NEUVE à chaque écran (Phaser réutilise l'instance avec `scene.start` : champs non remis à zéro, nouvelles
   données ignorées pendant le chargement). Pas de clé unique : Phaser prend la clé du constructeur ; retirer puis remettre
   la même clé est immédiat hors d'une image (`whenFree`).
6. L'arrêt rendu par `show` retire aussi la scène et attend d'être hors d'une image (il vient souvent du `done` d'un
   combat, appelé en pleine image).
7. Le fond `#150f36` des combats est posé dans `init()` (visible pendant le chargement).
8. Contrôle : « quitter un combat avant la fin de son chargement » non reproduit en vrai (le bouton Quitter n'existe que
   dans le combat chargé) ; vérifié dans le code de Phaser (le chargeur d'une scène retirée ignore les fichiers qui
   arrivent ensuite). Le navigateur intégré étant caché (environ une image par seconde), les combats 2 et 3 ont été quittés
   par Pause → Quitter.
9. Relecture finale faite par l'auteur seul (règle d'économie alors en vigueur) ; relecteur indépendant lancé le 29/11 au
   soir, résultats dans `docs/reprise.md`.

Petits points laissés : une fenêtre mesurée pendant son animation d'ouverture (échelle 0,9) montre l'aperçu 10 % plus
petit jusqu'au contrôle de taille suivant (0,5 s) ; entre deux écrans, le jeu endormi garde son contexte WebGL et jusqu'à
64 Mo de dessins retirables (voulu, à surveiller sur un vieil iPhone).

## Relecture indépendante (29/11 au soir) et corrections (v0.83.0)

Relecteur indépendant : 0 critique, 2 importants, 2 mineurs ; les cinq points de « Review Focus » tiennent.

1. **Corrigé** : les dessins d'un écran qui n'avait rien de nouveau à charger (retour à l'accueil…) n'étaient jamais notés
   (la scène se crée pendant son démarrage, avant l'écoute CREATE) : la scène est maintenant ajoutée sans démarrer, écoutée,
   puis démarrée.
2. **Corrigé** : une erreur pendant une image Phaser laissait le jeu partagé figé pour toujours (`isProcessing` resté vrai,
   boucle morte qui se croit en marche) : à chaque écran, hors d'une image, `isProcessing` est remis à faux et la boucle
   relancée (endormie puis réveillée).
3. **Corrigé** (mineur) : l'arrêt est toujours fait plus tard (il venait parfois d'un toucher, Pause → Quitter, en plein
   traitement par Phaser).
4. **Corrigé** (mineur) : le cœur du jeu partagé est sorti dans `src/game/stage-core.ts`, sans Phaser, et testé avec un
   faux jeu (`tests/moteur-unique.test.ts`, bloc « jeu partagé ») ; `stage.ts` garde la toile et la création du jeu.
5. Laissés : si iOS ne rend jamais le contexte WebGL, les écrans restent vides jusqu'à la relance (on pourrait recréer le
   jeu quand `renderer.contextLost` reste vrai) ; plafond de 64 Mo à régler (un décor décodé pèse 22 à 25 Mo, un écran
   40 à 60 Mo : peu de dessins restent d'un écran à l'autre) ; Phaser garde son propre lecteur de sons inutilisé
   (`audio: { noAudio: true }` l'enlèverait).
