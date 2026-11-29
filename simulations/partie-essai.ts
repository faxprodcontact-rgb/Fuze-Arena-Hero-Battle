// Fabrique une partie d'essai (jours joués par le joueur automatique de vrai-jeu.ts) dans public/_save-test.json, pour
// regarder les écrans ou mesurer un combat (simulations/mesure-combat.mjs). Le fichier n'est jamais envoyé (.gitignore).
// Usage : npx tsx simulations/partie-essai.ts [jours, 10 par défaut]
import { writeFileSync } from 'node:fs';
import { RealPlayer } from './vrai-jeu';
import { getState } from '../src/game/state/store';

const days = Number(process.argv[2] ?? 10);
new RealPlayer('regulier', 3).run(days);
const s = getState();
s.name = 'Testeur';
writeFileSync('public/_save-test.json', JSON.stringify(s));
console.log(`partie d'essai : ${days} jours, niveau ${s.campaign.cleared}, ${s.heroes.length} héros → public/_save-test.json`);
