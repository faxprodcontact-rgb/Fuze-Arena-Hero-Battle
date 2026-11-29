// Point d'entrée du jeu.
import { startAudio } from './audio';
import { render } from 'preact';
// le style commun d'abord : les fichiers des sections (ui/sections/*.css, importés par leurs écrans) passent après lui
import './ui/style.css';
import { App } from './ui/app';
// l'essai d'habillage « pierre » (?theme=pierre, ui/theme.ts) : après tous les CSS, pour gagner à priorité égale
import './ui/theme-pierre.css';
import './ui/theme-pierre-or.css';
// plus aucun fond blanc (27/11) : les surfaces claires deviennent la pierre de l'autel de la fusion
import './ui/theme-sombre.css';
import { installButtons } from './ui/buttons';
import { installSigns } from './ui/px';
import { installSkin } from './ui/skin';
import { installTheme } from './ui/theme';
import { watchUpdates } from './updater';
import { artUrl } from './art-url';
import { finishSignIn } from './auth';
import { startCloudSave } from './cloud-save';
import { allowReload } from './reload-guard';
import { t } from './i18n';
import { open, toast } from './ui/nav';

// l'habillage de l'interface (style moderne, skin.ts), les petits signes (signs-art.ts) et les boutons de pierre
// (buttons.ts), posés avant le premier dessin
installSkin();
installTheme();
installSigns();
installButtons();
render(<App />, document.getElementById('game')!);
watchUpdates();
// sons et musique (audio.ts) : ils démarrent au premier toucher
startAudio();
// retour de Google / Apple (connexion branchée seulement, auth.ts) : le compte est lié à la partie
// (29/11 : si le morceau de la connexion ne se charge pas, la sauvegarde en ligne démarre quand même)
void finishSignIn().catch(() => null).then((r) => {
  if (r && !r.ok && r.reason === 'error') toast(t('auth.error'));
  // sauvegarde en ligne (cloud-save.ts) : la partie d'un compte lié est comparée à celle du compte, puis suivie
  void startCloudSave({
    ask: (choice) => open({ type: 'cloudChoice', choice }),
    // la partie du compte a remplacé celle du téléphone : on relance le jeu dessus (jamais en boucle : reload-guard.ts)
    adopted: () => {
      try {
        if (allowReload(sessionStorage, Date.now())) location.reload();
      } catch {
        // stockage de session interdit (page dans un cadre) : pas de rechargement, jamais de boucle
      }
    },
  });
});

// L'écran de chargement s'efface dès que les menus peuvent s'afficher proprement : la planche de pictos est arrivée
// (ou 6 s ont passé). On n'attend pas que tout le reste soit téléchargé.
const splash = document.getElementById('splash');
if (splash) {
  const start = performance.now();
  let hidden = false;
  const hide = () => {
    if (hidden) return;
    hidden = true;
    setTimeout(() => {
      splash.classList.add('done');
      setTimeout(() => { splash.classList.add('gone'); setTimeout(() => splash.remove(), 600); }, 250);
    }, Math.max(0, 400 - (performance.now() - start)));
  };
  const icons = new Image();
  icons.onload = icons.onerror = hide;
  icons.src = artUrl('art/icons.webp');
  setTimeout(hide, 6000);
}
