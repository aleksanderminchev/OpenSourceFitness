// npm run check: everything in SPEC 8 except the link check. Runs every step even when one fails,
// then prints a summary and exits non-zero if any step failed.
import { spawnSync } from 'node:child_process';

const steps = [
  { name: 'Type check', cmd: 'npm', args: ['run', '--silent', 'typecheck'] },
  { name: 'Lint', cmd: 'npm', args: ['run', '--silent', 'lint'] },
  { name: 'Tests', cmd: 'npm', args: ['test', '--silent'] },
  { name: 'Evals', cmd: 'npm', args: ['run', '--silent', 'eval'] },
  { name: 'Database tests', cmd: 'supabase', args: ['test', 'db'], needs: 'the Supabase CLI and Docker Desktop running' },
];

const results = [];
for (const s of steps) {
  console.log(`\n=== ${s.name} ===`);
  const r = spawnSync(s.cmd, s.args, { stdio: 'inherit', shell: process.platform === 'win32' });
  const status = r.error || r.status === null ? `could not run (needs ${s.needs ?? s.cmd})` : r.status === 0 ? 'ok' : 'failed';
  results.push({ name: s.name, status });
}

console.log('\n=== Summary ===');
for (const r of results) console.log(`${r.name.padEnd(16)} ${r.status}`);
process.exitCode = results.every((r) => r.status === 'ok') ? 0 : 1;
