# FitnessTracker

Open source fitness app that allows people to self host, maintain progressive overload, and be extremely free in building their gym schedule.

Log workouts fast on your phone: pick an exercise, log sets, see what you did last time. Free for anyone, with no app store: a web app for iPhone and an APK for Android (planned, [SPEC 4.15](docs/SPEC.md#415-open-source-and-free-for-anyone)).

**No accounts.** No sign-up, no sign-in, no email, no password. Everything stays on your phone; a backup file moves it to a new one.

**Status: milestone 0 done.** The app is created and its tests and evals are written first: they run and fail until the features are built. The reference database schema is designed, filled and tested. The full plan is in [docs/SPEC.md](docs/SPEC.md).

## Stack

| Part | Choice | Cost |
|---|---|---|
| App | Expo SDK 58 (React Native, TypeScript) | Free |
| On the iPhone | Expo Go from the App Store | Free |
| Data | SQLite on the device (`expo-sqlite`); no server, no login | Free |
| Reference schema | Postgres migrations and tests in `supabase/`, mirrored by the device database; the base for an optional server later | Free |
| Exercises | 887, from [free-exercise-db](https://github.com/yuhonas/free-exercise-db) | Public domain text |

No Mac and no paid Apple account are needed.

## What is in this repo

```
README.md                 this file
LICENSE                   MIT
CLAUDE.md                 rules and spec map loaded by Claude Code in every session
AGENTS.md                 Expo's guidance for coding agents (from the template)
src/app/                  screens (Expo Router); /design is the component showcase
assets/logo/              the logo files from the design system; app icons are rendered from them
public/                   web app manifest, icons and Cloudflare headers
src/logic/, src/import/, src/db/, src/design/   the app's logic, each file with its tests
src/data/exercises.json   the catalogue shipped in the app
evals/                    eval cases (JSON lines) and the eval runner
scripts/check.mjs         npm run check
.claude/skills/           Claude Code workflows: design-system, db-migration, spec-change
docs/SPEC.md              decisions, features, data, tests and evals, design system, milestones
docs/plan-template.csv    the easy structure for importing a plan (SPEC 4.13)
.env.example              settings for the optional server (Later); v1 needs none
supabase/config.jsonc     Supabase CLI settings
supabase/migrations/
  ..._initial_schema.sql      4 tables plus access rules
  ..._exercise_catalogue.sql  the 887 exercises
  ..._timers_supersets_stats.sql  rest times, supersets, settings, session stats
  ..._exercise_categories.sql     body part, movement pattern, resistance; catalogue fixes
  ..._exercise_notes.sql          your notes per exercise and its own unit (kg or lb)
supabase/tests/           database checks (supabase test db)
```

## The reference database (for developers)

The app keeps its data on the device. The Postgres schema in `supabase/` is the reference the device database mirrors, with tests that keep it right; it is also the starting point for an optional server later. Nobody who uses the app needs it.

To run its tests you need the Supabase command-line tool and Docker. On this PC they are installed:

| Tool | Version | Installed with | Update with |
|---|---|---|---|
| Supabase CLI | 3.6.0 | [Scoop](https://scoop.sh) | `scoop update supabase` |
| Docker Desktop | 29.9 | already there | Docker Desktop |
| Node.js | 26 | already there | |

On another Windows PC: install Scoop, then `scoop install supabase`. Start Docker Desktop first; the first start downloads a few GB.

```powershell
supabase start      # local Postgres with all migrations applied
supabase test db    # runs the checks in supabase/tests
supabase db reset   # rebuild it from the migrations
supabase stop       # stop it (data is kept)
```

## Commands

```powershell
npm install          # once
npm start            # the app in Expo Go (scan the QR code)
npm run lint         # ESLint (TypeScript best practice), no warnings allowed
npm test             # tests
npm run eval         # evals, with a score table
npm run check        # type check, lint, tests, evals and database tests, with a summary
npm run build:web    # the web app (iPhone Home Screen) into dist/, works offline
npm run e2e:web      # a real workout in that build, driven in Chrome
npm run publish:phone  # all the checks, then publish to Expo Go (eas update)
npm run tokens       # regenerate src/design/tokens.ts after refreshing tokens.json
```

## Next step

Milestone 2 is mostly built; what is left needs you (see [docs/SPEC.md](docs/SPEC.md#12-what-has-been-tested)). Also finish milestone 1 on your phone: the Expo Go and web app route checks and approving the look (steps in [docs/SPEC.md](docs/SPEC.md#12-what-has-been-tested)). Review the alternatives draft in `evals/alternatives.jsonl` (set `reviewed` to true as you go).

## Licence

MIT, see [LICENSE](LICENSE). The exercise catalogue comes from [free-exercise-db](https://github.com/yuhonas/free-exercise-db) under the Unlicense; its images are not included.
