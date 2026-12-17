// Writes src/data/exercises.json from the reference database (SPEC 2: the catalogue ships inside the app).
// Needs the local stack running: `supabase start` (Docker Desktop).
// Usage: node scripts/export-catalogue.mjs
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const container = process.env.SUPABASE_DB_CONTAINER ?? 'supabase_db_FitnessTracker';
const sql = `select json_agg(json_build_object(
  'id', id, 'name', name, 'category', category, 'trackingType', tracking_type,
  'equipment', equipment, 'level', level, 'force', force, 'mechanic', mechanic,
  'primaryMuscles', primary_muscles, 'secondaryMuscles', secondary_muscles,
  'pattern', pattern, 'bodyPart', body_part, 'resistance', resistance,
  'instructions', instructions) order by id)
from public.exercises where user_id is null`;

const out = execFileSync('docker', ['exec', container, 'psql', '-U', 'postgres', '-At', '-c', sql], {
  encoding: 'utf8',
  maxBuffer: 64 * 1024 * 1024,
});
const rows = JSON.parse(out);
writeFileSync('src/data/exercises.json', JSON.stringify(rows) + '\n');
console.log(`Wrote ${rows.length} exercises to src/data/exercises.json`);
