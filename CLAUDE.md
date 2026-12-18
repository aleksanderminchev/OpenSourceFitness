# CLAUDE.md

A free, open-source workout logger for phones (repo: OpenSourceFitness; the app's name, FitnessTracker or OpenSourceFitness, is still undecided). Status: planning. The spec and the reference database exist; no app code yet.

**`docs/SPEC.md` is the source of truth.** It is not loaded automatically (about 20,000 tokens): before working on a feature, read the sections it touches (map below), and keep the spec in step with every change.

## Hard rules

- **No accounts.** No sign-up, sign-in, email or password. All data lives in the device's SQLite database. The "device ID" is a random installation ID made on first start, never a hardware ID. No analytics, ads or tracking. (SPEC 2, 6, 4.15)
- **Free for everyone.** No paid services and no app stores: iPhone gets the web app (Home Screen), Android a signed APK from GitHub Releases. Every library must work in Expo Go **and** on the web, or have a web fallback behind the same interface. (SPEC 4.15, 7)
- **Tests and evals first.** Each milestone starts by writing its tests and eval cases (SPEC 8, 10).
- **Design system first.** Screens use only the design system's tokens and components; a new need means a new component there first (SPEC 9). The design system is a Claude artifact: use the `design-system` skill to change it.
- **Weights are stored in kg** and shown in the person's unit (kg or lb), converted only for display and import (SPEC 5, 4.13).
- **Never commit:** secrets (`.env`, `supabase/.temp`), anyone's data, or paid/copyrighted training programs (`imports/private/` is git-ignored; import test files are generated). Never include free-exercise-db's images.
- **Commits** are authored and committed as Aleksander Minchev with the GitHub noreply address on the repo's first commit (`git log -1 --format=%ae b5c9a77`), not the global git email. **No `Co-Authored-By: Claude` or any Claude attribution** in commits or PRs. Commit and push only when asked; check `git ls-files` and grep for secrets before every push. The repository is public.

## Implementation journey

Every change, however small, goes through these steps in order. Don't skip ahead with known errors.

1. **Tests first**, then the code (SPEC 8): write or update the tests for the behaviour, then make the change.
2. **Type check:** `npm run typecheck`. Zero errors.
3. **Lint:** `npm run lint` (ESLint, `--max-warnings 0`). Fix every error *and* warning in the code; `npm run lint:fix` does the mechanical ones. Never silence a rule with a disable comment or by loosening `eslint.config.js` to get past it; if a rule is wrong for this project, change the config on purpose and say why.
4. **Tests:** `npm test`. Fix the code until they pass. Change a test only when it contradicts the spec, and then say so.
5. **Evals** when logic or content changed: `npm run eval`.
6. **Clean comments:** run the `clean-comments` skill on the files you changed.
7. **Full check:** `npm run check` (type check, lint, tests, evals, database tests). After changing screens or storage, also `npm run build:web` and `npm run e2e:web`. Then commit, only when asked. To put it on the phone: `npm run publish:phone` (checks, then `eas update`).

## TypeScript

- `strict`, plus `noUnusedLocals`, `noImplicitReturns`, `noFallthroughCasesInSwitch`, `noImplicitOverride` (tsconfig.json).
- No `any` (use `unknown` and narrow); no non-null `!` (narrow with a check or a type guard); `import type` / inline `type` for types.
- No floating promises: `await` them, or `void x.catch(...)` when fire-and-forget is meant.
- Prefer pure functions on plain data for logic (`src/logic`, `src/workout/actions.ts`), with React only in screens and providers.
- Narrow types at the edges (database rows, JSON files, user input) and keep the inside fully typed.

## Spec map (`docs/SPEC.md`)

| Section | Contents |
|---|---|
| 1–3 | Goal and assumptions; decisions (Expo, device database, device ID, catalogue, distribution); running it in Expo Go while building |
| 4.1–4.9 | Rest and break timers, supersets, averages and suggested weight, history calendar, video and feel-it, alternatives, saved workouts, drop and rest-pause sets, moving and minimising |
| 4.10–4.13 | Exercise categories, substitution, programs, import from Excel/CSV (streaming, readability limit, units) |
| 4.14–4.16 | Share a copy (collaboration is Later); open source and free distribution; metric and imperial swap |
| 5 | Screens, set-row columns, settings, units |
| 6 | Data: device database, backups, planned schema changes per milestone |
| 7 | Technical choices and libraries |
| 8 | Tests and evals, commands |
| 9 | Design system: tokens, components |
| 10–13 | Milestones M0–M9, risks, what has been tested, sources |

## Repo

- `docs/SPEC.md` spec; `docs/plan-template.csv` the easy import structure.
- `supabase/migrations`, `supabase/tests`: the Postgres **reference schema** the device database mirrors, with pgTAP tests. Also the base for an optional server later.
- `src/logic`, `src/import`, `src/db`, `src/design`: the app's logic, each `x.ts` beside its `x.test.ts`. Functions not built yet throw `NotImplementedError` (SPEC 8: tests first); a milestone is done when its tests pass. Don't weaken a test to make it pass: change the spec first if the behaviour should change.
- `src/app`: screens (Expo Router). `/design` is the showcase of every component; add each new component there. `+html.tsx` must keep placing `headNodes` and `bodyNodes` from `useServerDocumentContext()` (SDK 58), or the web build loses its scripts.
- `src/design/components`: the React Native versions of the design system's components, using only `useTheme()` colours and `tokens.ts` values. `src/design/tokens.ts` is generated (`npm run tokens`); never edit it.
- Images: only the logo files in `assets/logo` and icons rendered from them. No template or stock images.
- Tests: React Native Testing Library 14's `render` is async: `await render(...)`.
- `src/db`: the device database. `sql.ts` is the interface; `expoDb.ts` the app's (expo-sqlite, sync API), `testDb.ts` the tests' (Node's `node:sqlite`; never import it from app code). Change the schema only by appending to `migrations.ts`, mirroring `supabase/migrations`, with tests in `db.test.ts`. On the web the database opens after the page loads (`DeviceProvider`): static rendering runs in Node, where there is none.
- Web hosting rules live in `public/_headers` and `public/_redirects` (every `/exercise/*` address is served by one page).
- `src/data/exercises.json`: the catalogue shipped in the app; regenerate with `node scripts/export-catalogue.mjs` (local stack running) after a catalogue migration.
- `src/design/tokens.json`: copied from the design system; refresh it when tokens change there.
- `evals/`: eval cases as JSON lines and `run.ts`. `alternatives.jsonl` is a draft until the owner sets `reviewed: true`.

## Commands

```
supabase start | supabase test db | supabase db reset | supabase stop   # needs Docker Desktop running
npm run typecheck | npm run lint | npm run lint:fix | npm test | npm run eval | npm run eval:links | npm run check | npm run build:web | npm run e2e:web | npm run publish:phone
```

On this Windows PC `supabase` is a Scoop shim (`%USERPROFILE%\scoop\shims`). In PowerShell add it to PATH first; Git Bash does not see it.

## Expo

Expo's own rules for agents (install with `npx expo install`, read the versioned docs, never trust memory for Expo APIs):

@AGENTS.md

## Writing (spec, README, app text)

- Plain, short sentences. Tables for comparisons. Sentence case. Numbers first ("100 × 8", "Rest 2:00").
- No emoji, no exclamation marks, no praise. Address the user as "you".
- App copy follows the design system README's Content rules.
- A spec change updates every place it touches: the date line at the top, the v1 list, the feature section, screens, settings, data, tests, evals, components, milestones, risks, sources.

## Skills in this repo

- `design-system`: change the Claude design system artifact safely.
- `db-migration`: add a reference-schema migration, test first.
- `spec-change`: add or change a feature in the spec.
- `clean-comments`: remove needless comments from changed code (the last step of the journey).
