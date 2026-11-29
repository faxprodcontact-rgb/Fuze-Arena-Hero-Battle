// La durée d'un combat à l'écran (29/11/2026, demande du propriétaire : « rapide au début, un peu plus long ensuite,
// jamais aussi long qu'avant, environ 20 s au plus »). Les règles ne changent pas (même résultat, même difficulté) :
// le combat est calculé d'avance (moins d'un centième de seconde), et un combat long est simplement montré plus vite.
//   - jusqu'à SHORT secondes de règles : montré tel quel ;
//   - au-delà, chaque seconde de règles ne prend plus que SLOPE seconde à l'écran ;
//   - jamais plus de MAX_TEMPO fois plus vite (au-delà, les coups deviendraient illisibles).
// Mesures (joueur régulier, 150 jours, médiane des victoires de campagne, vitesse ×1) : niveaux 1-20 : 1 à 8 s ;
// 21-200 : 15 s → 12 s à l'écran ; 201-600 : 20 à 26 s → 14 à 16 s ; 601-1 200 : 27 à 34 s → 16 à 19 s.
// Les ×2 et ×3 du joueur s'ajoutent par-dessus.

const SHORT = 8;
const SLOPE = 0.45;
const MAX_TEMPO = 2.2;

/** Durée à l'écran (s, vitesse ×1) d'un combat qui dure `seconds` secondes de règles. */
export function screenSeconds(seconds: number): number {
  const s = seconds <= SHORT ? seconds : SHORT + (seconds - SHORT) * SLOPE;
  return Math.max(s, seconds / MAX_TEMPO);
}

/** Combien de fois plus vite que les règles le combat est montré (1 = tel quel). */
export function displayTempo(seconds: number): number {
  return seconds <= SHORT ? 1 : seconds / screenSeconds(seconds);
}
