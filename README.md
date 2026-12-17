# FitnessTracker

Open source fitness app that allows people to self host, maintain progressive overload, and be extremely free in building their gym schedule.

Log workouts fast on your phone: pick an exercise, log sets, see what you did last time. Free for anyone, with no app store: a web app for iPhone and an APK for Android (planned, [SPEC 4.15](docs/SPEC.md#415-open-source-and-free-for-anyone)).

**Status: planning.** The stack is chosen and the database is designed, filled and tested. No app code exists yet. The full plan is in [docs/SPEC.md](docs/SPEC.md).

## Stack

| Part | Choice | Cost |
|---|---|---|
| App | Expo SDK 58 (React Native, TypeScript) | Free |
| On the iPhone | Expo Go from the App Store | Free |
| Database and login | Supabase (hosted Postgres) | Free plan |
| Exercises | 887, from [free-exercise-db](https://github.com/yuhonas/free-exercise-db) | Public domain text |

No Mac and no paid Apple account are needed.

## What is in this repo

```
README.md                 this file
LICENSE                   MIT
docs/SPEC.md              decisions, features, data, tests and evals, design system, milestones
docs/plan-template.csv    the easy structure for importing a plan (SPEC 4.13)
.env.example              the two settings the app will need
supabase/config.jsonc     Supabase CLI settings
supabase/migrations/
  ..._initial_schema.sql      4 tables plus access rules
  ..._exercise_catalogue.sql  the 887 exercises
  ..._timers_supersets_stats.sql  rest times, supersets, settings, session stats
  ..._exercise_categories.sql     body part, movement pattern, resistance; catalogue fixes
supabase/tests/           database checks (supabase test db)
```

## Set up the database (about 10 minutes, once)

You need a free account at [supabase.com](https://supabase.com) and the Supabase command-line tool. On this PC it is already installed:

| Tool | Version | Installed with | Update with |
|---|---|---|---|
| Supabase CLI | 3.6.0 | [Scoop](https://scoop.sh) | `scoop update supabase` |
| Docker Desktop | 29.9 | already there | Docker Desktop |
| Node.js | 26 | already there | |

On another Windows PC: install Scoop, then `scoop install supabase`. Docker is only needed for the local copy of the database and for backups.

1. In Supabase, create a project. Pick the Frankfurt region and save the database password somewhere safe.
2. Copy the project ref from the dashboard address: `supabase.com/dashboard/project/<project-ref>`.
3. In a terminal in this folder, run:

   ```powershell
   supabase login
   supabase link --project-ref <project-ref>
   supabase db push --dry-run --remote
   supabase db push --remote
   ```

   `--remote` matters: without it, version 3 of the tool targets a database on your own computer.
4. Check it in the dashboard's SQL Editor. This should return 887:

   ```sql
   select count(*) from exercises;
   ```
5. Under Authentication, add yourself as a user, then turn off new sign-ups. You are the only user.

## Local copy of the database (for testing changes)

Start Docker Desktop first. The first start downloads a few GB.

```powershell
supabase start      # local Supabase with all migrations applied; prints local URLs
supabase test db    # runs the checks in supabase/tests
supabase db reset   # rebuild the local database from the migrations
supabase stop       # stop it (data is kept)
```

Test a new migration here before `supabase db push --remote`.

## Next step

Milestone 0 in [docs/SPEC.md](docs/SPEC.md#10-milestones): create the app and write the tests and evals first, then (M1) prove it opens offline on your iPhone and build the design system.

## Licence

MIT, see [LICENSE](LICENSE). The exercise catalogue comes from [free-exercise-db](https://github.com/yuhonas/free-exercise-db) under the Unlicense; its images are not included.
