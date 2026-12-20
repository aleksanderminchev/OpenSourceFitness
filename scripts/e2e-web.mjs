// npm run e2e:web — a real workout in the web build, driven in headless Chrome over the DevTools protocol (SPEC 4.15):
// open, start an empty workout, add bench press, plan and log a set, see the rest timer, finish, reload, find it in History.
// Needs Google Chrome; set CHROME_PATH if it is not in the default Windows place. Run `npm run build:web` first.
import { spawn } from 'node:child_process';
import { createReadStream, existsSync, mkdtempSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';

const OUT = mkdtempSync(join(tmpdir(), 'ft-e2e-shots-'));
const DIST = 'dist';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json', '.ttf': 'font/ttf' };

// The same headers and rewrite as public/_headers and public/_redirects on Cloudflare Pages.
const server = createServer((req, res) => {
  let p = decodeURIComponent((req.url ?? '/').split('?')[0]);
  if (p === '/') p = '/index.html';
  let f = join(DIST, p);
  if (!existsSync(f) && existsSync(`${f}.html`)) f += '.html';
  if (!existsSync(f) && p.startsWith('/exercise/')) f = join(DIST, 'exercise', '[id].html');
  if (!existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[extname(f)] ?? 'application/octet-stream', 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp' });
  createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const BASE = `http://localhost:${server.address().port}`;

const chrome = spawn(process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--remote-debugging-port=9333', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'ft-e2e-'))}`, '--window-size=500,1000', 'about:blank',
]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws; let seq = 0; const waiting = new Map();
const send = (method, params = {}) => new Promise((res) => { const id = ++seq; waiting.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
const evalJs = async (expr) => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
const log = (...a) => console.log(...a);

async function waitFor(desc, expr, ms = 15000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (await evalJs(expr)) return true; await sleep(250); }
  throw new Error(`Timed out waiting for: ${desc}`);
}
// An exact label first, else the first label starting with it.
const byLabel = (l) => `(() => { const all = [...document.querySelectorAll('[aria-label]')]; return all.find(e => e.getAttribute('aria-label') === ${JSON.stringify(l)}) ?? all.find(e => e.getAttribute('aria-label').startsWith(${JSON.stringify(l)})); })()`;
async function click(label) {
  await waitFor(`"${label}"`, `!!${byLabel(label)}`);
  const box = await evalJs(`(() => { const e = ${byLabel(label)}; e.scrollIntoView({block:'center'}); const r = e.getBoundingClientRect(); return {x: r.x + r.width/2, y: r.y + r.height/2}; })()`);
  for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: box.x, y: box.y, button: 'left', clickCount: 1 });
  await sleep(300);
}
/** Press on an element (at fx, fy of its box), optionally hold, move by dx, dy in steps, and let go: a real mouse drag. */
async function drag(label, dx, dy, { holdMs = 0, fx = 0.5, fy = 0.5 } = {}) {
  await waitFor(`"${label}"`, `!!${byLabel(label)}`);
  const b = await evalJs(`(() => { const e = ${byLabel(label)}; e.scrollIntoView({block:'center'}); const r = e.getBoundingClientRect(); return {x: r.x + r.width * ${fx}, y: r.y + r.height * ${fy}}; })()`);
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: b.x, y: b.y, button: 'left', buttons: 1, clickCount: 1 });
  if (holdMs) await sleep(holdMs);
  for (let i = 1; i <= 12; i++) {
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: b.x + (dx * i) / 12, y: b.y + (dy * i) / 12, button: 'left', buttons: 1 });
    await sleep(20);
  }
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: b.x + dx, y: b.y + dy, button: 'left', buttons: 0, clickCount: 1 });
  await sleep(400);
}
const cardOrder = `[...document.querySelectorAll('[aria-label]')].map(e => e.getAttribute('aria-label')).filter(l => /^(A\\d )?(Barbell Bench Press - Medium Grip|Bent Over Barbell Row)(, next)?$/.test(l)).join(' | ')`;

async function shot(name) {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(OUT, `${name}.png`), Buffer.from(r.result.data, 'base64'));
}
const text = () => evalJs('document.body.innerText');

try {
  let info;
  for (let i = 0; i < 40 && !info; i++) { try { info = await (await fetch('http://127.0.0.1:9333/json/list')).json(); } catch { await sleep(250); } }
  ws = new WebSocket(info.find((t) => t.type === 'page').webSocketDebuggerUrl);
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && waiting.has(d.id)) { waiting.get(d.id)({ result: d.result, error: d.error }); waiting.delete(d.id); } };
  await new Promise((r) => (ws.onopen = r));
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });

  await send('Page.navigate', { url: `${BASE}/` });
  await waitFor('app loaded', `document.body.innerText.includes('Start empty workout')`, 30000);
  log('1 app opened, database ready');
  await evalJs('window.confirm = () => true; true');

  await click('Start empty workout');
  await waitFor('workout screen', `document.body.innerText.includes('No exercises yet')`);
  log('2 empty workout started');

  await click('Add exercise');
  await waitFor('picker', `!!${byLabel('Search exercises')}`);
  await send('Runtime.evaluate', { expression: `(() => { const i = document.querySelector('input[aria-label="Search exercises"]'); i.focus(); return true; })()` });
  await send('Input.insertText', { text: 'Barbell Bench Press - Med' });
  await click('Barbell Bench Press - Medium Grip');
  await waitFor('bench card', `document.body.innerText.includes('Barbell Bench Press - Medium Grip') && document.body.innerText.includes('PREVIOUS')`);
  log('3 bench press added');

  await click('Edit set 1');
  await waitFor('set sheet', `!!document.querySelector('input[aria-label="Weight (kg)"]')`);
  await send('Runtime.evaluate', { expression: `document.querySelector('input[aria-label="Weight (kg)"]').focus()` });
  await send('Input.insertText', { text: '100' });
  await send('Runtime.evaluate', { expression: `document.querySelectorAll('input[aria-label="Reps"]')[0].focus()` });
  await send('Input.insertText', { text: '8' });
  await click('Save');
  await waitFor('set saved', `!!${byLabel('Log set 1, 100 kg × 8')}`);
  log('4 set 1 planned: 100 kg × 8');

  await click('Log set 1, 100 kg × 8');
  await waitFor('rest bar', `!!${byLabel('Rest, ')}`);
  const rest = await evalJs(`${byLabel('Rest, ')}.getAttribute('aria-label')`);
  log(`5 set logged; rest timer running: "${rest}"`);
  await shot('e2e-workout');
  await click('Open the full rest timer');
  await waitFor('full rest view', `!!${byLabel('Shrink the rest timer')} && document.body.innerText.includes('next set 2')`);
  await shot('e2e-rest-full');
  await click('Shrink the rest timer');
  await waitFor('compact again', `!!${byLabel('Open the full rest timer')}`);
  log('5c full rest view opens with what is next, and shrinks again');

  await click('Weight unit kg, change');
  await click('Only this exercise in lb');
  await waitFor('lb tag', `!!${byLabel('shown in lb')} && !!${byLabel('Set 1 logged, 220.5 lb')}`);
  await click('Weight unit lb, change');
  await click('Back to kg for this exercise');
  await waitFor('back in kg', `!${byLabel('shown in lb')} && !!${byLabel('Set 1 logged, 100 kg')}`);
  log('5a one exercise shown in lb, then back to kg');

  await click('Add a rest-pause mini-set to the last set');
  await click('Log set 3');
  await waitFor('pause chip', `!!${byLabel('Pause, 0:1')}`);
  log(`5b rest-pause: "${await evalJs(`${byLabel('Pause, ')}.getAttribute('aria-label')`)}"`);

  await click('Add exercise');
  await waitFor('picker', `!!${byLabel('Search exercises')}`);
  await send('Runtime.evaluate', { expression: `(() => { const i = document.querySelector('input[aria-label="Search exercises"]'); i.focus(); return true; })()` });
  await send('Input.insertText', { text: 'Bent Over Barbell Row' });
  await click('Bent Over Barbell Row');

  const rows = `document.querySelectorAll('[aria-label$=", swipe left to delete"]').length`;
  const rowsBefore = await evalJs(rows);
  await drag('Set 2, swipe left to delete', -260, 0, { fx: 0.85 });
  await waitFor('toast and one row fewer', `!!${byLabel('Set 2 deleted')} && ${rows} === ${rowsBefore - 1}`);
  await click('Undo');
  await waitFor('row back', `!${byLabel('Set 2 deleted')} && ${rows} === ${rowsBefore}`);
  log('5f swipe a set row left: deleted with a toast; Undo brings it back');

  const before = await evalJs(cardOrder);
  await drag('Move Bent Over Barbell Row: hold and drag', 0, -700, { holdMs: 450 });
  await waitFor('row above bench', `${cardOrder}.startsWith('Bent Over Barbell Row')`);
  await click('Undo');
  await waitFor('order restored', `${cardOrder} === ${JSON.stringify(before)}`);
  log('5g hold ≡ and drag: the row moves above the bench press; Undo puts it back');

  await click('Menu for Barbell Bench Press - Medium Grip');
  await click('Superset with the next exercise');
  await waitFor('superset rail and ring', `!!${byLabel('Superset A')} && [...document.querySelectorAll('[aria-label]')].some(e => /^A2 Bent Over Barbell Row, next$/.test(e.getAttribute('aria-label')))`);
  log('5d superset A drawn with its rail; A2 is ringed as next');

  await click('Break timer');
  await click('1:00');
  await waitFor('break pill', `[...document.querySelectorAll('[aria-label]')].some(e => /^Break timer, [01]:\\d\\d left\\. Open$/.test(e.getAttribute('aria-label')))`);
  await shot('e2e-break-pill');
  log('5e break pill floats with the time left');

  await drag('Break timer, ', -300, -650);
  await waitFor('pill top left', `(() => { const r = ${byLabel('Break timer, ')}.getBoundingClientRect(); return r.left < 100 && r.top < 300; })()`);
  log('5h break pill dragged to the top-left corner and stays there');
  await click('Break timer, ');
  await waitFor('break sheet', `!!${byLabel('Stop the break')}`);
  await click('Close');
  await waitFor('sheet closed', `!${byLabel('Stop the break')}`);
  log('5j a tap on the pill still opens the break timer');

  await drag('Minimise the workout', 0, 160);
  await waitFor('minimised', `document.body.innerText.includes('Saved workouts') && !!${byLabel('Workout, ')}`);
  await click('Workout, ');
  await waitFor('workout open again', `!!${byLabel('Minimise the workout')}`);
  log('5i pull the header down: the workout minimises; the bar opens it again');

  await click('Finish');
  await waitFor('back on Workout tab', `document.body.innerText.includes('Saved workouts') && !document.body.innerText.includes('RUNNING')`);
  log('6 workout finished');

  await send('Page.navigate', { url: `${BASE}/history` });
  await waitFor('history after reload', `document.body.innerText.includes('2 sets · 800 kg')`, 30000);
  log('7 page reloaded: the workout is still there (2 sets · 800 kg)');
  await shot('e2e-history');

  await click('Workout, ');
  await click('Save as workout');
  await waitFor('saved-workout editor', `document.body.innerText.includes('Barbell Bench Press - Medium Grip') && !!document.querySelector('input[value^="Workout "]')`);
  await waitFor('no Move up in the editor', `!${byLabel('Move up')} && !${byLabel('Move down')}`);
  await drag('Move Bent Over Barbell Row: hold and drag', 0, -500, { holdMs: 450 });
  await waitFor('row first in the editor', `${cardOrder}.startsWith('Bent Over Barbell Row')`);
  log('8a saved-workout editor: drag the row above the bench press');
  await click('Save');
  await waitFor('editor closed', `!document.querySelector('input[value^="Workout "]')`);
  await send('Page.navigate', { url: `${BASE}/` });
  await waitFor('saved workout listed after reload', `!!${byLabel('Workout ')} && document.body.innerText.includes('Barbell Bench Press - Medium Grip') && !document.body.innerText.includes('No saved workouts yet')`, 30000);
  log('8 Save as workout from History: the new saved workout holds bench press');

  await click('Edit');
  await waitFor('editor kept the dragged order', `${cardOrder} === 'Bent Over Barbell Row | Barbell Bench Press - Medium Grip'`);
  await evalJs('window.confirm = () => true');
  await click('Delete');
  await waitFor('saved workout gone', `document.body.innerText.includes('No saved workouts yet')`);
  log('8b the dragged order was saved; Delete removes the saved workout');

  await send('Page.navigate', { url: `${BASE}/exercise/Barbell_Bench_Press_-_Medium_Grip` });
  await waitFor('averages on the bench page', `!!${byLabel('Your averages')} && document.body.innerText.includes('Best e1RM 126.7 kg')`, 30000);
  log('9a bench press page: your averages and best e1RM 126.7 kg');
  await send('Page.navigate', { url: `${BASE}/exercise/Machine_Bench_Press` });
  await waitFor('suggestion on the machine bench page', `!!${byLabel('Suggested start')} && document.body.innerText.includes('≈120 kg × 8') && !!${byLabel('rough estimate')}`, 30000);
  await shot('e2e-suggestion');
  log('9b machine bench page, never done: ≈120 kg × 8, rough, from bench press');
  await send('Page.navigate', { url: `${BASE}/` });
  await click('Start empty workout');
  await click('Add exercise');
  await waitFor('picker', `!!${byLabel('Search exercises')}`);
  await send('Runtime.evaluate', { expression: `document.querySelector('input[aria-label="Search exercises"]').focus()` });
  await send('Input.insertText', { text: 'Machine Bench' });
  await waitFor('suggestion in the picker', `!!${byLabel('Machine Bench Press, ≈120 kg × 8 · rough')}`);
  await click('Machine Bench Press, ≈120 kg × 8 · rough');
  await click('Edit set 1');
  await waitFor('offer in the set sheet', `!!${byLabel('Use ≈120 kg × 8')}`);
  await shot('e2e-set-offer');
  await click('Use ≈120 kg × 8');
  await click('Save');
  await waitFor('suggestion used', `!!${byLabel('Log set 1, 120 kg × 8')}`);
  log('9c Add exercise shows ≈120 kg × 8 · rough; the set stays empty until Use fills it');
  log(`E2E PASS (screenshots in ${OUT})`);
} catch (e) {
  log('E2E FAIL:', e.message, 'at', await evalJs('location.pathname').catch(() => '?'));
  log((await text().catch(() => '')).slice(0, 600));
  await shot('e2e-fail').catch(() => {});
  process.exitCode = 1;
} finally {
  ws?.close();
  chrome.kill();
  server.close();
}
