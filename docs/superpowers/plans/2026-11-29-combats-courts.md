# Combats courts et coups forts — plan de réalisation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** quand un combattant a pris du retard à l'écran, ses deux attaques de base en attente sont montrées en UN seul geste avec la somme des dégâts ; les règles n'attendent plus l'écran pour une attaque qui peut encore être regroupée.

**Architecture:** une règle pure `src/game/merge-hits.ts` (regrouper deux attaques, savoir si une attente peut encore absorber) ; `fight-view.ts` l'applique dans sa file par combattant (`strike`, `advanceTogether`) ; le chiffre d'un coup regroupé est montré en grand ; les barres de vie attendent les coups encore en file.

**Tech Stack:** TypeScript, Phaser 3.90, Vitest.

**Spec:** décision du propriétaire du 29/11/2026 (« Oui, on le fait »), idée « Combats courts et coups forts » de la revue (https://claude.ai/artifact/7yfjBYX7RUkG2NZtVE7Eze, « Idées pour aller plus loin ») telle que réexpliquée : règles exactes, aucun geste accéléré, deux coups montrés comme un seul gros coup, combat plus court à l'écran.

## Global Constraints

- Les règles (`src/core/battle/`) ne changent pas : même résultat, même rejeu par le serveur.
- Aucune accélération des gestes (refus du propriétaire) : seule la vitesse ×1/×2/×3 choisie par le joueur.
- Au plus 2 attaques montrées en une (`MERGE_MAX = 2`) ; seules les attaques de base se regroupent, jamais une spéciale.
- Commentaires en français, noms en anglais.

## Review Focus

1. Un coup regroupé dont la cible meurt dans les règles : elle tombe quand le coup regroupé arrive (killLater), pas avant.
2. Barres de vie : la barre d'une cible ne descend pas avant que le coup en attente soit montré, et ne descend pas deux fois.
3. Retard borné : un combattant bloqué (cible partie frapper) n'accumule jamais plus de 2 attaques ; une spéciale en attente arrête les règles.
4. Vague, duel, fin : ils attendent toujours que les coups en file soient joués.
5. Mode « chacun son tour » (`together = false`) inchangé.

---

### Task 1: La règle de regroupement (`merge-hits.ts`)

**Files:**
- Create: `src/game/merge-hits.ts`
- Test: `tests/combats-courts.test.ts`

**Interfaces:**
- Produces: `MERGE_MAX = 2` ; `interface Pending { e: BattleEvent; speed: number; merged?: number }` ; `mergeHit(a: Hit, b: Hit): Hit | null` ; `absorb(waiting: Pending, next: BattleEvent): boolean` (regroupe `next` dans `waiting` s'il le peut, en remplaçant `waiting.e` par un nouvel événement) ; `canAbsorb(p: Pending): boolean`.

- [ ] **Step 1: tests** : deux attaques de base, même auteur et même cible, dégâts → une attaque, somme, `crit`/`advantage`/`stun` = l'un ou l'autre, `merged` = 2 ; raté + dégâts → les dégâts ; raté + raté → raté ; soin + soin → somme ; pas de regroupement : autre cible, autre auteur, une spéciale, un statut, une troisième attaque ; `canAbsorb` : vrai pour une attaque seule, faux pour une spéciale ou une attaque déjà regroupée.
- [ ] **Step 2: Run** `npx vitest run tests/combats-courts.test.ts` → FAIL (module absent).
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** « Combats courts : règle de regroupement des attaques ».

### Task 2: Le combat regroupe (`fight-view.ts`)

**Files:** Modify `src/game/fight-view.ts` (`lanes`, `strike`, `advanceTogether`, `showHit`).

**Interfaces:** Consumes `absorb`, `canAbsorb`, `Pending` (tâche 1).

- [ ] **Step 1:** `lanes` : `wait: Pending[]`. `strike` : si la dernière attente de l'auteur absorbe le nouveau coup, ne rien empiler (noter le coup regroupé dans un `WeakSet<Hit>` pour l'afficher en grand).
- [ ] **Step 2:** `advanceTogether` : les règles attendent seulement si une file a 2 coups ou plus, ou un seul qui ne peut plus rien absorber.
- [ ] **Step 3:** rattrapage des barres : sauter aussi les cibles des coups encore en file.
- [ ] **Step 4:** `showHit` : un coup regroupé s'affiche en grand (`big`).
- [ ] **Step 5: Run** `npx tsc --noEmit`, `npm test`, `npm run build` → tout passe. Commit « Combats courts : deux attaques en attente montrées en un seul coup ».

### Task 3: Contrôle dans le vrai jeu

- [ ] **Step 1:** même combat (campagne 14-2, partie de 10 jours) joué jusqu'au bout avant (v0.82.0) et après : durée à l'écran, nombre de gestes d'attaque, coups regroupés ; résultat identique (victoire/défaite, dégâts).
- [ ] **Step 2:** aucun message d'erreur ; un coup regroupé vu à l'écran (chiffre en grand).
- [ ] **Step 3:** note dans `docs/journal.md`. Publier seulement si le propriétaire le demande.
