// L'application : barre du haut, raccourcis, onglets, fenêtres et combat.
import { musicFor, setMusic } from '../audio';
import { useEffect, useRef, useState } from 'preact/hooks';
import { accountXpForLevel } from '../../core/data/modes';
import { heroImage } from '../art';
import { runBattle } from '../scenes';
import { fmt, t } from '../i18n';
import { Backdrop } from './backdrop';
import { BarArt, ChromeDefs, LevelShield, Medallion } from './chrome';
import { defeatCause, ensureDay, finishBattle, type BattleRequest } from '../state/actions';
import { getState, useGame } from '../state/store';
import { tabDots } from './dots';
import { Btn, Icon, RedDot, Sign } from './kit';
import { avatarOf, teamPower } from '../state/selectors';
import { close, go, open, startBattle, useNav, type Modal, type Tab } from './nav';
import { AdventureScreen } from './screens/adventure';
import { CampaignScreen, FastLootModal, WorldMapModal } from './screens/campaign';
import { Prep } from './screens/prep';
import { ItemModal } from './screens/bag';
import { ForgePage } from './screens/forge';
import { FusionPage } from './screens/fusion';
import { ResetPage } from './screens/reset';
import { MissionPage } from './screens/mission';
import { DungeonPage } from './screens/dungeon';
import { FriendsPage } from './screens/friends';
import { LegendPickModal, LoginModal } from './screens/login';
import { TutorialHand } from './tutorial';
import { APK_URL, mustUpdate, nativePlatform } from '../min-version';
import { APP_VERSION } from '../version';
import { MailPage } from './screens/mail';
import { HeroDetail } from './screens/hero-detail';
import { HeroesScreen, JokerModal } from './screens/heroes';
import { AvatarModal } from './screens/avatar';
import { AuthSoonModal, CloudChoiceModal } from './sign-in';
import { AdModal, ConfirmModal, GainModal, LegalModal, NameScreen, QuestsModal, RenameModal, SettingsModal, ShopModal } from './screens/meta';
import { ChatModal, GuildScreen, RankingModal } from './screens/social';
import { FragmentsModal, WishModal, OddsModal, SummonResult, SummonScreen } from './screens/summon';

const TABS: Tab[] = ['campaign', 'heroes', 'summon', 'adventure', 'guild'];

/** Une monnaie du haut : l'icône déborde à gauche, le nombre est aligné à droite, un « + » s'il y a une boutique. */
/** Un petit message fait d'un seul signe (« ✓ » : c'est fait, « ★ » : une étoile de plus) : le signe dessiné. */
const TOAST_SIGNS: Record<string, preact.ComponentChildren> = { '✓': <Sign name="check" k={3} />, '★': <Sign name="star" k={4} /> };

function WalletPill({ k, n, onPlus }: { k: string; n: number; onPlus?: () => void }) {
  const Tag = onPlus ? 'button' : 'span';
  return (
    <Tag class="pill" onClick={onPlus}>
      <span class="pill-icon"><Icon name={k} size={22} /></span>
      <span class="pill-n">{fmt(n)}</span>
      {onPlus && <span class="plus">+</span>}
    </Tag>
  );
}

function TopBar() {
  const s = useGame();
  const face = avatarOf(s);
  return (
    <header class="topbar">
      <button class="avatar" aria-label={t('side.settings')} onClick={() => open({ type: 'settings' })}>
        <Medallion size={54}>{face && <img src={heroImage(face)} alt="" />}</Medallion>
        <LevelShield level={s.account.level} />
        <span class="avatar-xp" style={{ width: `${(s.account.xp / accountXpForLevel(s.account.level)) * 100}%` }} />
      </button>
      <div class="who">
        <strong>{s.name}</strong>
        <span class="power-chip"><Icon name="power" size={14} />{fmt(teamPower(s))}</span>
      </div>
      <div class="wallet">
        <WalletPill k="gold" n={s.wallet.gold} />
        <WalletPill k="essence" n={s.wallet.essence} />
        <WalletPill k="gems" n={s.wallet.gems} onPlus={() => open({ type: 'shop' })} />
      </div>
      {/* le dessin de la barre en dernier : les autres enfants gardent leur rang (le tutoriel compte les onglets) */}
      <BarArt kind="top" />
    </header>
  );
}

function TabBar({ tab }: { tab: Tab }) {
  const s = useGame();
  return (
    <nav class="tabbar">
      {TABS.map((x) => (
        <button class={`tabbar-btn${x === tab ? ' on' : ''}`} onClick={() => go(x)}>
          <Icon name={x} size={28} />
          <span>{t(`nav.${x}`)}</span>
          {x !== tab && tabDots[x](s) && <RedDot />}
        </button>
      ))}
      <BarArt kind="tabs" cols={TABS.length} />
    </nav>
  );
}

function ModalView({ modal }: { modal: Modal }) {
  switch (modal.type) {
    case 'hero': return <HeroDetail uid={modal.uid} />;
    case 'gain': return <GainModal title={modal.title} gain={modal.gain} damage={modal.damage} win={modal.win} lesson={modal.lesson} />;
    case 'summon': return <SummonResult heroes={modal.heroes} />;
    case 'quests': return <QuestsModal />;
    case 'shop': return <ShopModal tab={modal.tab} />;
    case 'ranking': return <RankingModal />;
    case 'chat': return <ChatModal />;
    case 'settings': return <SettingsModal />;
    case 'authSoon': return <AuthSoonModal provider={modal.provider} />;
    case 'cloudChoice': return <CloudChoiceModal choice={modal.choice} />;
    case 'avatar': return <AvatarModal />;
    case 'odds': return <OddsModal />;
    case 'fragments': return <FragmentsModal />;
    case 'wish': return <WishModal />;
    case 'confirm': return <ConfirmModal text={modal.text} onYes={modal.onYes} />;
    case 'ad': return <AdModal onDone={modal.onDone} />;
    case 'prep': return <Prep plan={modal.plan} team={modal.team} />;
    case 'fastLoot': return <FastLootModal />;
    case 'worldMap': return <WorldMapModal />;
    case 'rename': return <RenameModal />;
    case 'fusion': return <FusionPage uid={modal.uid} />;
    case 'forge': return <ForgePage />;
    case 'reset': return <ResetPage uid={modal.uid} />;
    case 'mission': return <MissionPage id={modal.id} />;
    case 'dungeon': return <DungeonPage kind={modal.kind} />;
    case 'friends': return <FriendsPage />;
    case 'login': return <LoginModal />;
    case 'legendPick': return <LegendPickModal />;
    case 'joker': return <JokerModal />;
    case 'mail': return <MailPage />;
    case 'item': return <ItemModal uid={modal.uid} />;
    case 'legal': return <LegalModal doc={modal.doc} />;
  }
}

function BattleOverlay({ request }: { request: BattleRequest }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!host.current) return;
    return runBattle(host.current, request, (result) => {
      const gain = finishBattle(request, result);
      startBattle(null);
      const named = request.kind === 'campaign' || request.kind === 'tower' || request.kind === 'dungeon';
      const title = `${t(`mode.${request.kind}`)}${named ? ` ${request.title}` : ''}`;
      if (request.damageMode) open({ type: 'gain', title, gain, damage: result.damage });
      else {
        // la défaite qui apprend (29/11) : une cause sûre et sa correction, seulement là où la section principale combat
        const mode = request.kind === 'campaign' || request.kind === 'tower' || request.kind === 'dungeon' ? request.kind : null;
        const cause = !result.win && mode ? defeatCause() : null;
        const lesson = cause && mode ? { cause, mode, dungeon: request.dungeon?.kind } : undefined;
        open({ type: 'gain', title, gain, win: result.win, lesson });
      }
    });
  }, [request]);
  // le combat se dessine dans la zone sûre (sous l'encoche, au-dessus de la barre de geste) : le cadre intérieur n'a pas de marge
  return <div class="battle"><div class="battle-host" ref={host} /></div>;
}

/** L'application est trop vieille (min-version.ts) : on la fait mettre à jour avant de jouer. */
function UpdateWall() {
  const android = nativePlatform() === 'android';
  const download = () => void import('@capacitor/browser').then(({ Browser }) => Browser.open({ url: APK_URL }));
  return (
    <div class="name-screen update-wall">
      <div class="name-card">
        <h1>{t('update.title')}</h1>
        <p class="center">{t(android ? 'update.android' : 'update.ios')}</p>
        {android && <Btn kind="green" wide onClick={download}>{t('update.download')}</Btn>}
      </div>
    </div>
  );
}

export function App() {
  useGame();
  const nav = useNav();
  const [, setClock] = useState(0);
  const [tooOld, setTooOld] = useState(false);
  // (29/11) la musique de l'écran : accueil, menus, combat, Événement et boss (audio.ts)
  useEffect(() => setMusic(musicFor(nav.tab, nav.battle)), [nav.tab, nav.battle]);
  // (29/11) applis iPhone / Android : trop vieilles par rapport au minimum publié sur le site → mise à jour d'abord
  useEffect(() => void mustUpdate(APP_VERSION).then(setTooOld), []);
  useEffect(() => {
    ensureDay();
    const day = setInterval(ensureDay, 30_000);
    // Le butin et les minuteurs avancent à l'écran.
    const clock = setInterval(() => setClock((x) => x + 1), 1000);
    return () => {
      clearInterval(day);
      clearInterval(clock);
    };
  }, []);
  return (
    <div class="app">
      <ChromeDefs />
      <TopBar />
      <main class={`content${nav.tab === 'campaign' ? ' content-home' : ''}${nav.tab === 'adventure' || nav.tab === 'summon' || nav.tab === 'heroes' || nav.tab === 'guild' ? ' content-adv' : ''}`}>
        {nav.tab === 'campaign' && <CampaignScreen running={!nav.battle && !nav.modals.some((m) => m.type === 'prep')} />}
        {nav.tab === 'heroes' && <Backdrop kind="heroes" />}
        {nav.tab === 'heroes' && <div class="adv-scroll"><HeroesScreen /></div>}
        {nav.tab === 'summon' && <Backdrop kind="summon" />}
        {nav.tab === 'summon' && <div class="adv-scroll"><SummonScreen /></div>}
        {nav.tab === 'adventure' && <Backdrop kind="adventure" />}
        {nav.tab === 'adventure' && <div class="adv-scroll"><AdventureScreen sub={nav.sub} /></div>}
        {nav.tab === 'guild' && <Backdrop kind="guild" />}
        {nav.tab === 'guild' && <div class="adv-scroll"><GuildScreen /></div>}
      </main>
      <TabBar tab={nav.tab} />
      {nav.modals.map((m) => <ModalView modal={m} />)}
      {nav.battle && <BattleOverlay request={nav.battle} />}
      {nav.toast && <div class="toast" onClick={close}>{TOAST_SIGNS[nav.toast] ?? nav.toast}</div>}
      {!getState().named && <NameScreen />}
      <TutorialHand />
      {tooOld && <UpdateWall />}
    </div>
  );
}
