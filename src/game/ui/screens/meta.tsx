// Fenêtres : quêtes, boutique et passe, réglages, récompenses, pub simulée, confirmation.
import { sfx } from '../../audio';
import { useEffect, useState } from 'preact/hooks';
import {
  AD_SECONDS, ARENA_LEAGUES, ARENA_SHOP, DAILY_CHESTS, DAILY_QUESTS, GUILD_SHOP, PASS_LEVELS, PASS_POINTS_PER_LEVEL,
  WEEKLY_CHESTS, WEEKLY_QUESTS, type Reward,
} from '../../../core/data/modes';
import { heroDef } from '../../../core/data/heroes';
import { RENAME_COST } from '../../../core/data/modes';
import { legalDoc, type LegalDoc } from '../../legal';
import { APP_VERSION } from '../../version';
import { fmt, t } from '../../i18n';
import {
  buyOffer, claimChest, claimPass, claimQuest, passLevel, questPoints,
  chooseName, deleteAccount, playerId, randomName, rename, setLang, setSetting,
  campaignPlan, dungeonPlan, fixDefeat, towerPlan, type DefeatCause,
} from '../../state/actions';
import { now, useGame } from '../../state/store';
import type { Gain } from '../../state/types';
import { Art, Bar, Btn, Cur, HeroCard, Icon, ItemIcon, Modal, Sign, Tabs } from '../kit';
import { close, go, open, prepare, toast, type Lesson } from '../nav';
import { Halo } from '../anim';
import { AvatarRow } from './avatar';
import { GemsTab, OffersTab, PassTab, RedScrollOffer } from '../sections/boutique-offres';
import { ModeShop } from '../sections/boutiques-modes';
import '../sections/boutique.css';
import { artUrl } from '../../art-url';
import { AccountRow, SignInCard } from '../sign-in';
import { signOut } from '../../auth';
import { backupInfo, clearBackup, eraseAccountOnline, restoreBackup } from '../../cloud-save';

export function QuestsModal() {
  const s = useGame();
  const [kind, setKind] = useState<'daily' | 'weekly'>('daily');
  const defs = kind === 'daily' ? DAILY_QUESTS : WEEKLY_QUESTS;
  const box = kind === 'daily' ? s.daily : s.weekly;
  const chests = kind === 'daily' ? DAILY_CHESTS : WEEKLY_CHESTS;
  const points = questPoints(kind);
  const max = chests[chests.length - 1]!.points;
  return (
    <Modal title={t('side.quests')} wide>
      <Tabs value={kind} onChange={setKind} options={[['daily', t('quests.daily')], ['weekly', t('quests.weekly')]]} />
      <div class="activity">
        <Bar value={points} max={max} color="var(--gold)" label={`${t('quests.activity')} ${points}`} />
        <div class="chests">
          {chests.map((c, i) => {
            const done = box.chests.includes(i);
            const ready = !done && points >= c.points;
            return (
              <button class={`chest-btn${done ? ' done' : ''}${ready ? ' ready' : ''}`} style={{ left: `${(c.points / max) * 100}%` }}
                onClick={() => {
                  const gain = claimChest(i, kind);
                  if (gain) open({ type: 'gain', title: t('quests.activity'), gain });
                }}>
                <Art name={done ? 'chestOpen' : ready ? 'chestReady' : 'chestClosed'} size={36} class="chest-mini" />
                <small>{c.points}</small>
              </button>
            );
          })}
        </div>
      </div>
      <ul class="quests">
        {defs.map((q) => {
          const progress = Math.min(q.goal, box.quests[q.id] ?? 0);
          const claimed = box.claimed.includes(q.id);
          const ready = !claimed && progress >= q.goal;
          return (
            <li class={claimed ? 'done' : ''}>
              <div class="grow">
                <strong>{t(`quest.${q.event}`)}</strong>
                <Bar value={progress} max={q.goal} label={`${progress} / ${q.goal}`} />
              </div>
              <span class="pts">+{q.points}</span>
              {claimed ? <span class="muted small">{t('claimed')}</span> : (
                <Btn kind={ready ? 'gold' : 'ghost'} small disabled={!ready} onClick={() => claimQuest(q.id, kind)}>{t('claim')}</Btn>
              )}
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}

function simulatedBuy(id: string) {
  open({
    type: 'confirm',
    text: t('shop.simulated'),
    onYes: () => {
      const gain = buyOffer(id);
      if (gain) open({ type: 'gain', title: id.startsWith('gems') ? t('shop.gems') : t(`offer.${id}`), gain });
    },
  });
}

export function ShopModal({ tab: initial = 'offers' }: { tab?: 'offers' | 'pass' | 'exchange' }) {
  const s = useGame();
  const [tab, setTab] = useState<'offers' | 'gems' | 'pass' | 'exchange'>(initial);
  const level = passLevel(s);
  return (
    <Modal title={t('side.shop')} wide>
      <div class={`bq bq-tab-${tab}`}>
      <Tabs value={tab} onChange={setTab} options={[
        ['offers', t('shop.offers')], ['gems', t('shop.gems')], ['pass', t('shop.pass')], ['exchange', t('shop.exchange')],
      ]} />
      {tab === 'offers' && <OffersTab onBuy={simulatedBuy} />}
      {tab === 'gems' && <GemsTab onBuy={simulatedBuy} />}
      {tab === 'pass' && <PassTab onBuy={() => simulatedBuy('pass')} />}
      {tab === 'exchange' && (
        <div class="bq-ex">
          <RedScrollOffer />
          <ModeShop kind="arena" items={ARENA_SHOP} league={[...ARENA_LEAGUES].reverse().find((l) => s.arena.points >= l.from)?.id} compact />
          <ModeShop kind="guild" items={GUILD_SHOP} compact />
        </div>
      )}
      </div>
    </Modal>
  );
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button class="setting-row" role="switch" aria-checked={on} onClick={() => onChange(!on)}>
      <span>{label}</span>
      <span class={`switch${on ? ' on' : ''}`}><span /></span>
    </button>
  );
}

function LinkRow({ label, onClick, danger }: { label: string; onClick: () => void; danger?: boolean }) {
  return (
    <button class={`setting-row${danger ? ' danger' : ''}`} onClick={onClick}>
      <span>{label}</span>
      <Sign name="chev-s" class="chev" />
    </button>
  );
}

export function SettingsModal() {
  const s = useGame();
  const backup = backupInfo();
  return (
    <Modal title={t('side.settings')}>
      <section class="settings-group">
        <h3>{t('settings.account')}</h3>
        <AvatarRow />
        <div class="setting-row static">
          <span>{t('settings.name')}</span>
          <span class="row gap-s center-y">
            <b>{s.name}</b>
            <Btn kind="ghost" small onClick={() => open({ type: 'rename' })}>{t('settings.rename')}</Btn>
          </span>
        </div>
        <div class="setting-row static">
          <span>{t('settings.id')}</span>
          <b class="mono">{playerId(s)}</b>
        </div>
        <AccountRow />
        {/* (29/11) la partie remplacée lors d'un choix ou d'une reprise du compte : on peut la reprendre */}
        {backup && (
          <LinkRow label={`${t('settings.backup')} : ${backup.name} · ${fmt(backup.stage)}`} onClick={() => open({
            type: 'confirm', text: t('settings.backupConfirm'),
            onYes: () => { restoreBackup(); close(); toast('✓'); },
          })} />
        )}
      </section>

      <section class="settings-group">
        <h3>{t('settings.game')}</h3>
        <div class="setting-row static">
          <span>{t('settings.lang')}</span>
          <span class="row gap-s">
            <Btn kind={s.lang === 'fr' ? 'green' : 'ghost'} small onClick={() => setLang('fr')}>Français</Btn>
            <Btn kind={s.lang === 'en' ? 'green' : 'ghost'} small onClick={() => setLang('en')}>English</Btn>
          </span>
        </div>
        <Toggle label={t('settings.sound')} on={s.settings.sound} onChange={(v) => setSetting('sound', v)} />
        <Toggle label={t('settings.music')} on={s.settings.music} onChange={(v) => setSetting('music', v)} />
        <Toggle label={t('settings.notifications')} on={s.settings.notifications} onChange={(v) => setSetting('notifications', v)} />
      </section>

      <section class="settings-group">
        <h3>{t('settings.info')}</h3>
        <LinkRow label={t('legal.privacy')} onClick={() => open({ type: 'legal', doc: 'privacy' })} />
        <LinkRow label={t('legal.terms')} onClick={() => open({ type: 'legal', doc: 'terms' })} />
        <LinkRow label={t('legal.notice')} onClick={() => open({ type: 'legal', doc: 'notice' })} />
        <LinkRow label={t('summon.odds')} onClick={() => open({ type: 'odds' })} />
        <LinkRow label={t('legal.support')} onClick={() => open({ type: 'legal', doc: 'support' })} />
        <LinkRow label={t('legal.credits')} onClick={() => open({ type: 'legal', doc: 'credits' })} />
        <LinkRow label={t('settings.delete')} danger onClick={() => open({
          type: 'confirm', text: t('settings.deleteConfirm'),
          // (29/11) sans réseau, la partie en ligne ne peut pas être effacée : on refuse au lieu de faire semblant
          onYes: () => open({ type: 'confirm', text: t('settings.deleteConfirm2'), onYes: () => void eraseAccountOnline().then((ok) => {
            if (!ok) return void toast(t('settings.deleteOffline'));
            clearBackup();
            void signOut();
            deleteAccount();
            close();
          }) }),
        })} />
        <p class="muted small center">{t('settings.version')} {APP_VERSION}</p>
      </section>

    </Modal>
  );
}

/** Champ de nom avec un dé qui propose un nom au hasard. */
function NameField({ value, onInput, error }: { value: string; onInput: (v: string) => void; error: string | null }) {
  return (
    <div class="name-field">
      <div class="row gap-s">
        <input id="player-name" value={value} maxLength={16} autoComplete="off"
          onInput={(e) => onInput((e.target as HTMLInputElement).value)} />
        <button class="dice bt bt-ardoise bt-l" aria-label={t('name.random')} onClick={() => onInput(randomName())}><Icon name="dice" size={40} /></button>
      </div>
      <span class={`muted small${error ? ' error' : ''}`}>{error ? t(error) : t('name.rule')}</span>
    </div>
  );
}

/**
 * Premier lancement : d'abord la connexion (Google, Apple ou invité, sign-in.tsx), puis le nom.
 * Revenu de Google / Apple (la page se recharge), le compte est déjà lié : on passe directement au nom.
 */
export function NameScreen() {
  const s = useGame();
  const [guest, setGuest] = useState(false);
  const [name, setName] = useState(randomName());
  const [error, setError] = useState<string | null>(null);
  return (
    <div class="name-screen" style={{ backgroundImage: `linear-gradient(180deg, #120c3366, #120c33d9), url(${artUrl('art/chargement/chargement.webp')})` }}>
      {/* refaite le 26/11 (demande du propriétaire) : plus d'image, une carte bleu nuit cerclée d'or */}
      {!s.auth && !guest ? <SignInCard onGuest={() => setGuest(true)} /> : (
        <div class="name-card">
          <h1>{t('name.title')}</h1>
          <NameField value={name} onInput={(v) => { setName(v); setError(null); }} error={error} />
          <Btn kind="green" wide onClick={() => setError(chooseName(name))}>{t('ok')}</Btn>
        </div>
      )}
    </div>
  );
}

export function RenameModal() {
  const s = useGame();
  const [name, setName] = useState(s.name);
  const [error, setError] = useState<string | null>(null);
  return (
    <Modal title={t('settings.rename')}>
      <NameField value={name} onInput={(v) => { setName(v); setError(null); }} error={error} />
      <Btn kind="gold" wide disabled={s.wallet.gems < RENAME_COST} onClick={() => {
        const err = rename(name);
        if (err) setError(err);
        else { close(); toast('✓'); }
      }}>
        <Cur k="gems" n={RENAME_COST} />
      </Btn>
    </Modal>
  );
}

export function LegalModal({ doc }: { doc: LegalDoc | 'support' }) {
  const s = useGame();
  if (doc === 'support') {
    return (
      <Modal title={t('legal.support')}>
        <p>{t('legal.supportText')}</p>
        <div class="setting-row static"><span>{t('settings.id')}</span><b class="mono">{playerId(s)}</b></div>
        <p class="muted small">{t('legal.supportContact')}</p>
      </Modal>
    );
  }
  return (
    <Modal title={t(`legal.${doc}`)}>
      <article class="legal">
        {legalDoc(doc, s.lang).map((b) => ('h' in b ? <h3>{b.h}</h3> : <p>{b.p}</p>))}
      </article>
    </Modal>
  );
}

export function GainModal({ title, gain, damage, win, lesson }: { title: string; gain: Gain; damage?: number; win?: boolean; lesson?: Lesson }) {
  // (29/11) un gain hors combat (le combat a déjà sonné sa victoire ou sa défaite)
  useEffect(() => { if (win === undefined && damage === undefined) sfx('reward'); }, []);
  const empty = !Object.keys(gain.currencies).length && !gain.heroes.length && !gain.items.length && !gain.fragments && !gain.xp;
  return (
    <Modal title={title}>
      {win !== undefined && <div class="result-stage">{win && <Halo size={164} />}<Art class={`result-art ${win ? 'win' : 'lose'}`} name={win ? 'trophy' : 'defeat'} /></div>}
      {win !== undefined && <div class={`result-title ${win ? 'win' : 'lose'}`}>{win ? t('result.victory') : t('result.defeat')}</div>}
      {lesson && <DefeatLesson lesson={lesson} />}
      {damage !== undefined && <p class="center">{t('result.damage')} : <b class="gold-text">{damage.toLocaleString('fr-FR')}</b></p>}
      <div class="gain">
        {Object.entries(gain.currencies).map(([k, v]) => <Cur k={k} n={v ?? 0} big />)}
        {gain.fragments && <span class="cur cur-big">{heroDef(gain.fragments.defId).name} <Cur k="fragments" n={gain.fragments.amount} /></span>}
        {gain.xp ? <span class="cur cur-big"><Icon name="levelUp" size={26} /><span>{t('event.xp', { n: gain.xp })}</span></span> : null}
      </div>
      {gain.items.length > 0 && <div class="items-row">{gain.items.map((it) => <ItemIcon item={it} />)}</div>}
      {gain.heroes.length > 0 && <div class="grid">{gain.heroes.map((h) => <HeroCard hero={h} small />)}</div>}
      {empty && damage === undefined && win !== true && <p class="center muted">{t('result.nothing')}</p>}
      <Btn kind="green" wide onClick={close}>{t('ok')}</Btn>
    </Modal>
  );
}

/** Le picto muet de chaque cause de défaite (state/actions.ts, defeatCause). */
const LESSON_ICON: Record<DefeatCause, string> = { notFull: 'heroes', noHealer: 'healer', misplaced: 'protector', levelUp: 'levelUp' };

/**
 * La défaite qui apprend (29/11/2026, décision du propriétaire) : un seul signe muet (la cause, sans phrase) et un bouton
 * qui corrige ; après une correction de la section, la préparation du même combat s'ouvre pour réessayer tout de suite.
 */
function DefeatLesson({ lesson }: { lesson: Lesson }) {
  const fix = () => {
    close();
    if (lesson.cause === 'levelUp') { go('heroes'); return; }
    if (!fixDefeat(lesson.cause)) return;
    const plan = lesson.mode === 'campaign' ? campaignPlan() : lesson.mode === 'tower' ? towerPlan() : lesson.dungeon ? dungeonPlan(lesson.dungeon) : null;
    if (plan) prepare(plan);
  };
  return (
    <div class="defeat-lesson">
      <span class={`defeat-sign sign-${lesson.cause}`} aria-label={t(`lesson.${lesson.cause}`)}><Icon name={LESSON_ICON[lesson.cause]} size={44} /></span>
      <Btn kind="gold" onClick={fix}><Icon name={lesson.cause === 'levelUp' ? 'levelUp' : 'heroes'} size={20} />{t('lesson.fix')}</Btn>
    </div>
  );
}

export function AdModal({ onDone }: { onDone: () => void }) {
  const [left, setLeft] = useState(AD_SECONDS);
  useEffect(() => {
    if (left <= 0) {
      close();
      onDone();
      return;
    }
    const id = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);
  return (
    <div class="modal-back ad">
      <div class="ad-box">
        <span class="tag">{t('ad')}</span>
        <div class="ad-count">{left}</div>
      </div>
    </div>
  );
}

export function ConfirmModal({ text, onYes }: { text: string; onYes: () => void }) {
  return (
    <Modal title={text}>
      <div class="row gap">
        <Btn kind="green" wide onClick={() => { close(); onYes(); }}>{t('yes')}</Btn>
        <Btn kind="ghost" wide onClick={close}>{t('no')}</Btn>
      </div>
    </Modal>
  );
}
