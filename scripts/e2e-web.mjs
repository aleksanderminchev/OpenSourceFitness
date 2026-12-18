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
const byLabel = (l) => `[...document.querySelectorAll('[aria-label]')].find(e => e.getAttribute('aria-label').startsWith(${JSON.stringify(l)}))`;
async function click(label) {
  await waitFor(`"${label}"`, `!!${byLabel(label)}`);
  const box = await evalJs(`(() => { const e = ${byLabel(label)}; e.scrollIntoView({block:'center'}); const r = e.getBoundingClientRect(); return {x: r.x + r.width/2, y: r.y + r.height/2}; })()`);
  for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: box.x, y: box.y, button: 'left', clickCount: 1 });
  await sleep(300);
}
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

  await click('Finish');
  await waitFor('back on Workout tab', `document.body.innerText.includes('Saved workouts') && !document.body.innerText.includes('RUNNING')`);
  log('6 workout finished');

  await send('Page.navigate', { url: `${BASE}/history` });
  await waitFor('history after reload', `document.body.innerText.includes('1 sets · 800 kg')`, 30000);
  log('7 page reloaded: the workout is still there (1 sets · 800 kg)');
  await shot('e2e-history');
  log(`E2E PASS (screenshots in ${OUT})`);
} catch (e) {
  log('E2E FAIL:', e.message);
  log((await text().catch(() => '')).slice(0, 600));
  await shot('e2e-fail').catch(() => {});
  process.exitCode = 1;
} finally {
  ws?.close();
  chrome.kill();
  server.close();
}
