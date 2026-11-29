// Tours de parole du jeu unique (stage.ts, 29/11/2026) : chaque écran qui affiche une scène prend un tour ; son arrêt ne
// fait rien si un autre écran a pris la main depuis. Exemple : accueil → fiche héros, l'accueil s'arrête APRÈS que la
// fiche a lancé son aperçu ; sans tours, cet arrêt tardif endormirait l'aperçu. Règle pure (tests/moteur-unique.test.ts).

export class Turns {
  private last = 0;
  private open = 0;

  /** Un nouvel écran prend la main ; l'ancien tour est fini. */
  begin(): number {
    this.open = ++this.last;
    return this.open;
  }

  /** Ce tour est-il encore celui de l'écran affiché ? */
  isCurrent(id: number): boolean {
    return id !== 0 && id === this.open;
  }

  /** L'écran de ce tour s'arrête (sans effet si un autre a pris la main depuis). */
  end(id: number): void {
    if (id === this.open) this.open = 0;
  }

  /** Aucun écran n'a la main (le jeu peut dormir). */
  none(): boolean {
    return this.open === 0;
  }
}
