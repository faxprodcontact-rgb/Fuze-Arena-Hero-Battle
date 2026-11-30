// Le cœur du jeu unique (stage.ts), sans Phaser pour pouvoir le tester avec un faux jeu (tests/moteur-unique.test.ts) :
// les tours de parole, l'ajout d'une scène neuve, l'arrêt, la relance de la boucle. stage.ts y ajoute la toile (cadre,
// taille) et la création du jeu Phaser.
//
// Revue du 29/11 (relecteur indépendant) :
// - la scène est ajoutée sans démarrer, son écoute CREATE posée, puis démarrée : une scène qui n'a rien de nouveau à
//   charger se crée PENDANT son démarrage (retour à l'accueil…) et ses dessins n'étaient jamais notés (texture-budget.ts) ;
// - une erreur pendant une image Phaser laisse `isProcessing` vrai et la boucle morte (elle se croit encore en marche) :
//   tout écran suivant restait figé jusqu'à la relance de l'appli. Hors d'une image, on remet `isProcessing` à faux et on
//   relance la boucle (endormie puis réveillée) à chaque écran ;
// - l'arrêt est toujours fait plus tard : il vient souvent d'un toucher (Pause → Quitter) ou d'une image de la scène
//   elle-même, qu'il ne faut pas détruire en plein traitement.
import { Turns } from './turns';

/** Ce dont le jeu unique se sert dans une scène Phaser. */
export interface SceneLike {
  sys: { settings: { key: string } };
  events: { once(event: string, fn: () => void): unknown };
}

/** Ce dont le jeu unique se sert dans le jeu Phaser (un faux suffit pour les tests). */
export interface GameLike {
  isRunning: boolean;
  events: { once(event: string, fn: () => void): unknown };
  scene: {
    isProcessing: boolean;
    add(key: string, scene: never, autoStart?: boolean): SceneLike | null;
    start(key: string, data?: object): unknown;
    stop(key: string): unknown;
    remove(key: string): unknown;
    getScenes(isActive?: boolean): SceneLike[];
  };
  loop: { sleep(): void; wake(): void };
}

/** Événements de Phaser (Phaser.Core.Events.READY, Phaser.Scenes.Events.CREATE). */
const READY = 'ready';
const CREATE = 'create';

export class StageCore {
  private readonly turns = new Turns();

  /**
   * @param onCreate appelé quand une scène affichée est prête (noter ses dessins)
   * @param later remet une action à plus tard, hors de l'image ou du toucher en cours (setTimeout 0 ; manuel en test)
   * @param onRest appelé quand le jeu s'endort, plus aucune scène affichée (alléger les dessins gardés, 30/11)
   */
  constructor(
    private readonly onCreate: (scene: SceneLike) => void,
    private readonly later: (fn: () => void) => void = (fn) => void setTimeout(fn, 0),
    private readonly onRest: (g: GameLike) => void = () => {},
  ) {}

  /** Affiche une scène neuve ; renvoie la fonction qui l'arrête (sans effet si un autre écran a pris la main depuis). */
  run(g: GameLike, key: string, scene: unknown, data: object): () => void {
    const id = this.turns.begin();
    this.whenFree(g, () => {
      if (!this.turns.isCurrent(id)) return;
      this.revive(g);
      this.clear(g);
      // une scène neuve à chaque fois (sa clé est celle de son constructeur) ; l'écoute CREATE avant le démarrage
      const sc = g.scene.add(key, scene as never, false);
      sc?.events.once(CREATE, () => this.onCreate(sc));
      g.scene.start(key, data);
      // relancer la boucle même si une erreur l'a arrêtée sans le dire
      g.loop.sleep();
      g.loop.wake();
    });
    return () => {
      if (!this.turns.isCurrent(id)) return;
      this.turns.end(id);
      this.later(() => this.whenFree(g, () => {
        if (!this.turns.none()) return; // un autre écran a pris la main entre-temps
        this.revive(g);
        this.clear(g);
        g.loop.sleep();
        this.onRest(g);
      }));
    };
  }

  /** Phaser n'accepte d'ajouter ou de retirer une scène qu'en dehors de son image en cours, et une fois prêt. */
  private whenFree(g: GameLike, fn: () => void): void {
    if (!g.isRunning) g.events.once(READY, () => this.later(fn));
    else if (g.scene.isProcessing) this.later(fn);
    else fn();
  }

  /** Appelé hors d'une image (jamais pendant) : `isProcessing` encore vrai = une image interrompue par une erreur. */
  private revive(g: GameLike): void {
    g.scene.isProcessing = false;
  }

  /** Arrête et retire toutes les scènes (leurs objets sont libérés ; les dessins restent dans le jeu). */
  private clear(g: GameLike): void {
    for (const sc of [...g.scene.getScenes(false)]) {
      const key = sc.sys.settings.key;
      g.scene.stop(key);
      g.scene.remove(key);
    }
  }
}
