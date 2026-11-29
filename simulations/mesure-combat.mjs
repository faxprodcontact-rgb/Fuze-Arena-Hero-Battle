// Mesure d'un vrai combat dans un Chrome sans fenêtre (29/11/2026, combats courts et coups forts) : le même combat de
// campagne, rejoué depuis la même partie d'essai, chronométré à l'écran ; nombre de gestes et de coups des règles ;
// erreurs de la page. Sert à comparer avant / après un changement de l'affichage des combats.
//
// Préparer : `npx tsx simulations/partie-essai.ts` (une fois, puis garder le même fichier pour comparer),
//            `npm run dev -- --port 5173 --strictPort` (le jeu en local ; le crochet window.__game n'existe qu'en local).
// Lancer :   `node simulations/mesure-combat.mjs [combats=1] [nom=mesure]` ; `CAPTURES=1` garde des images du combat
//            (mesure-*.jpg dans le dossier courant) ; `CHROME=<chemin>` si Chrome n'est pas à sa place habituelle (Mac).
// Le combat est déterministe (même partie = même graine) : le nombre de tours des règles doit rester le même.
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [runs = '1', label = 'mesure'] = process.argv.slice(2);
const GAME = 'http://localhost:5173';
const PORT = 9333;
const chromePath = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// un Chrome à part (profil jetable), sans fenêtre
const chrome = spawn(chromePath, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'mesure-'))}`,
  '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });
let target;
for (let i = 0; i < 50 && !target; i++) {
  await sleep(200);
  target = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' }).then((r) => r.json(), () => undefined);
}
if (!target) throw new Error('Chrome ne répond pas (CHROME=<chemin> ?)');
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pending = new Map();
const errors = [];
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); }
  else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails?.exception?.description ?? d.params.exceptionDetails?.text);
  else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push(d.params.args.map((a) => a.value ?? a.description).join(' '));
};
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400));
  return r.result?.result?.value;
};
const waitFor = async (expr, ms = 60000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { if (await ev(expr)) return; await sleep(100); }
  throw new Error('trop long : ' + expr);
};

try {
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  for (let n = 0; n < Number(runs); n++) {
    // la partie d'essai, sons coupés, remise à chaque combat (le combat d'avant a changé la graine)
    await send('Page.navigate', { url: `${GAME}/_save-test.json` });
    await sleep(800);
    await ev(`(async () => { const s = JSON.parse(await (await fetch('/_save-test.json')).text()); s.settings.music = false; s.settings.sound = false; localStorage.clear(); localStorage.setItem('hero-battle-v2', JSON.stringify(s)); return 1; })()`);
    await send('Page.navigate', { url: `${GAME}/` });
    await waitFor(`!!document.querySelector('.dock-fight') && !!window.__game`, 30000);
    await sleep(1500);
    await ev(`document.querySelector('.dock-fight').click(), 1`);
    await waitFor(`!!document.querySelector('.prep-go button')`);
    await sleep(500);
    await ev(`(() => { window.__m = { attaque: 0, speciale: 0, ruleAttacks: 0, ruleSkills: 0 }; document.querySelector('.prep-go button').click(); return 1; })()`);
    // dès que la scène existe : compter les gestes (hdStrike) et les coups des règles (battle.step)
    await waitFor(`(() => { const sc = window.__game.scene.getScene('battle'); if (!sc || !sc.battle) return false; if (sc.__wrapped) return true; sc.__wrapped = 1;
      const hd = sc.hdStrike.bind(sc); sc.hdStrike = (a, which, ...r) => { window.__m[which]++; return hd(a, which, ...r); };
      const b = sc.battle, st = b.step.bind(b); b.step = () => { const evs = st(); for (const e of evs) { if (e.type === 'attack') window.__m.ruleAttacks++; if (e.type === 'skill') window.__m.ruleSkills++; } return evs; };
      window.__sc = sc; window.__tStart = performance.now(); return true; })()`, 30000);
    if (process.env.CAPTURES) {
      for (let k = 0; k < 60 && (await ev(`!!document.querySelector('.battle-host')`)); k++) {
        if (k % 6 === 0) {
          const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 60 });
          if (shot.result?.data) writeFileSync(`${label}-${n + 1}-${k}.jpg`, Buffer.from(shot.result.data, 'base64'));
        }
        await sleep(500);
      }
    }
    await waitFor(`!document.querySelector('.battle-host')`, 600000);
    const r = await ev(`({ ecranS: +((performance.now() - window.__tStart) / 1000).toFixed(1), tours: window.__sc.battle.tick, victoire: window.__sc.battle.win, ...window.__m })`);
    console.log(label, n + 1, JSON.stringify(r));
  }
  console.log('erreurs', JSON.stringify(errors.slice(0, 10)));
} finally {
  ws.close();
  chrome.kill();
}
