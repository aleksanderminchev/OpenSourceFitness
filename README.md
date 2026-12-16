# FitnessTracker

A small personal iPhone app for logging workouts: pick an exercise, log sets, see what you did last time.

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
docs/SPEC.md              decisions, features, data model, milestones
.env.example              the two settings the app will need
supabase/config.jsonc     Supabase CLI settings
supabase/migrations/
  ..._initial_schema.sql      4 tables plus access rules
  ..._exercise_catalogue.sql  the 887 exercises
```

## Set up the database (about 10 minutes, once)

You need Node.js 22.13+ or 24.3+ (`node --version`) and a free account at [supabase.com](https://supabase.com).

1. In Supabase, create a project. Pick the Frankfurt region and save the database password somewhere safe.
2. Copy the project ref from the dashboard address: `supabase.com/dashboard/project/<project-ref>`.
3. In a terminal in this folder, run:

   ```powershell
   npx supabase@3 login
   npx supabase@3 link --project-ref <project-ref>
   npx supabase@3 db push --dry-run --remote
   npx supabase@3 db push --remote
   ```

   `--remote` matters: without it, version 3 of the tool targets a database on your own computer.
4. Check it in the dashboard's SQL Editor. This should return 887:

   ```sql
   select count(*) from exercises;
   ```
5. Under Authentication, add yourself as a user, then turn off new sign-ups. You are the only user.

## Next step

Milestone 0 in [docs/SPEC.md](docs/SPEC.md#8-milestones): an almost empty app running on your iPhone, showing the exercise list.
