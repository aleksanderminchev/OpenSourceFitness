// npm run publish:phone -- "message": checks the app, then publishes it to Expo Go on the phone with `eas update` (SPEC 3, 8).
// Stops at the first failing step. Tests and evals for later milestones (NotImplementedError, "not implemented", "needs review",
// "later") do not block; any other failure does. The database tests are left to `npm run check` (they need Docker).
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const shell = process.platform === 'win32';
const run = (cmd, args, opts = {}) => spawnSync(cmd, args, { shell, encoding: 'utf8', ...opts });
const stop = (why) => { console.error(`\nNot published: ${why}`); process.exit(1); };
const step = (name) => console.log(`\n=== ${name} ===`);

step('Type check');
if (run('npm', ['run', '--silent', 'typecheck'], { stdio: 'inherit' }).status !== 0) stop('type errors');

step('Lint');
if (run('npm', ['run', '--silent', 'lint'], { stdio: 'inherit' }).status !== 0) stop('lint errors or warnings');

step('Tests');
const report = join(mkdtempSync(join(tmpdir(), 'ft-publish-')), 'jest.json');
run('npx', ['jest', '--silent', '--json', `--outputFile=${report}`], { stdio: ['ignore', 'ignore', 'inherit'] });
let results;
try { results = JSON.parse(readFileSync(report, 'utf8')); } catch { stop('the tests did not run'); }
const failed = results.testResults.flatMap((f) => f.assertionResults.filter((a) => a.status === 'failed').map((a) => ({ file: f.name, ...a })));
const real = failed.filter((a) => !a.failureMessages.join('\n').includes('NotImplementedError'));
const suiteErrors = results.testResults.filter((f) => f.status === 'failed' && f.assertionResults.length === 0);
console.log(`${results.numPassedTests} passed, ${failed.length - real.length} not built yet (later milestones), ${real.length} failed`);
for (const a of real) console.log(`  failed: ${a.fullName}`);
for (const f of suiteErrors) console.log(`  could not run: ${f.name}\n${f.message}`);
if (real.length || suiteErrors.length) stop('failing tests');

step('Evals');
const ev = run('npm', ['run', '--silent', 'eval'], { stdio: ['ignore', 'pipe', 'inherit'] });
process.stdout.write(ev.stdout ?? '');
if (ev.error || /\bFAIL\b/.test(ev.stdout ?? '')) stop('an eval failed');

step('Web build and browser test');
if (run('npm', ['run', '--silent', 'build:web'], { stdio: 'inherit' }).status !== 0) stop('the web build failed');
if (run('npm', ['run', '--silent', 'e2e:web'], { stdio: 'inherit' }).status !== 0) stop('the browser test failed');

step('Publish to Expo Go');
// git is a real executable, so it runs without the shell: cmd.exe would split "--format=%h %s" at the space.
const git = (...args) => spawnSync('git', args, { encoding: 'utf8' }).stdout?.trim() ?? '';
const commit = git('log', '-1', '--format=%h %s');
const dirty = git('status', '--porcelain') !== '';
// npx needs the shell on Windows, where cmd.exe gives " and % their own meaning even inside quotes.
const message = (process.argv.slice(2).join(' ') || `${commit}${dirty ? ' + uncommitted changes' : ''}`).replace(/["%]/g, "'").trim();
if (!message) stop('no update message (pass one: npm run publish:phone -- "message")');
const up = run('npx', ['eas-cli@latest', 'update', '--branch', 'main', '--environment', 'production', '--non-interactive', '--message', `"${message}"`], { stdio: 'inherit' });
if (up.status !== 0) stop('eas update failed (are you logged in? npx eas-cli@latest login)');
console.log('\nPublished. On the phone: close Expo Go fully and open the project; if it still shows the old version, close and open it once more.');
