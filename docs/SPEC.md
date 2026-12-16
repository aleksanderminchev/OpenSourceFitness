# FitnessTracker: spec and plan

Written 16 December 2026. Prices and limits were checked that day and can change.

## 1. Goal

Log a gym workout on an iPhone faster than in a notes app, and always see last time's numbers while doing it.

**Assumptions** (correct these before milestone 1 if they are wrong)

- One user: you.
- Mostly strength training, with some cardio and stretching.
- Kilograms and metres.
- Windows PC, no Mac, and no wish to pay Apple 99 USD a year.

## 2. Decisions

### App: Expo (React Native, TypeScript)

| Option | Verdict |
|---|---|
| **Expo + Expo Go** | **Chosen.** Works from Windows, runs on a real iPhone, no Apple account, and can become a proper App Store app later without a rewrite. |
| Web app added to the Home Screen | Good fallback. Free and independent of Expo Go, but weaker for timers, haptics and offline use. Expo can export one from the same code. |
| Swift / SwiftUI | Best iPhone feel, but needs a Mac. |
| Flutter | Also needs macOS to build for iPhone, and has no official equivalent of Expo Go. |

### Database: Supabase

| Option | Free plan | Verdict |
|---|---|---|
| **Supabase** | 500 MB, 2 projects, login included. Pauses after about a week with little activity; you resume it by hand. No automatic backups. | **Chosen.** Plain Postgres, login and API in one place, and well documented with Expo. |
| Neon | 1 GB per project, login included. Sleeps when idle and wakes by itself. 6-hour restore window. | Runner-up. Better if the pausing becomes annoying. It is also Postgres, so the tables would move; the login and access rules would need rework. |
| Firebase | Not compared in detail | Document database. "Best set for this exercise" style questions suit SQL better. |
| On-phone only (SQLite) | Free | Simplest of all, but nothing is backed up if the phone is lost. |

Size is not a concern: the exercise catalogue takes about 2 MB of the 500 MB.

### Exercises: free-exercise-db

887 exercises with muscles, equipment, level and instructions. The text is public domain.

**Its images are left out on purpose.** The project's own README warns not to assume the images are public domain. v1 is text only.

## 3. How it runs on your iPhone

| When | How | PC needed? |
|---|---|---|
| Developing | `npx expo start` on the PC, scan the QR code. Sign in to the same Expo account on the PC and in Expo Go. | Yes |
| At the gym | Publish with `eas update`, then open the project from your account inside Expo Go. | No |
| Later, if wanted | Paid Apple account: own icon, TestFlight, no Expo Go. | No |

Know these before starting:

- **The app lives inside Expo Go**, without its own Home Screen icon.
- **Expo Go supports only the newest Expo version.** When it moves to SDK 59, this project must be upgraded before it opens again. Expect this a few times a year.
- **The gym route is the biggest unknown.** Expo's documents allow opening your own published updates in Expo Go, but they do not promise it works with no signal. Milestone 0 tests this first. If it fails, switch to the Home Screen web app, or pay Apple.

## 4. Features

### v1

1. **Sign in** once with email and password, and stay signed in.
2. **Exercise list:** search by name, filter by muscle and equipment, read instructions.
3. **Custom exercises:** add, edit, archive.
4. **Log a workout:** start, add exercises, log sets, finish. Each exercise shows last time's sets and pre-fills them.
5. **Repeat a past workout** as the starting point for a new one.
6. **History:** past workouts, newest first; open, edit, delete.
7. **Works without signal** during a workout (section 6).

### Later

Rest timer, progress charts and personal records, saved routines, CSV export, body weight, Apple Health (needs a paid Apple account or a Mac).

### Not planned

Social features, coaching, calorie tracking, Android polish.

## 5. Screens

```
Tabs:  Workout        History         Exercises
         |               |                |
      Start empty     List by date     Search + filters
      Repeat last        |                |
         |            Workout detail   Exercise detail
      Active workout                   (instructions, past sets)
         |                                |
      Add exercise                     New custom exercise
```

Active workout is the screen that matters. Rules: log a repeated set in **one tap**, large number inputs, usable with one hand.

## 6. Data

```mermaid
erDiagram
  USERS ||--o{ WORKOUTS : logs
  USERS ||--o{ EXERCISES : "adds custom"
  WORKOUTS ||--o{ WORKOUT_EXERCISES : contains
  EXERCISES ||--o{ WORKOUT_EXERCISES : "used in"
  WORKOUT_EXERCISES ||--o{ SETS : has
```

| Table | Holds |
|---|---|
| `exercises` | Built-in rows (`user_id` empty, read-only) and your own |
| `workouts` | Start, finish, name, notes |
| `workout_exercises` | Which exercises, in which order |
| `sets` | Reps, weight (kg), time (s), distance (m), warm-up flag |

`tracking_type` on each exercise decides which inputs appear:

| Type | Exercises | Example |
|---|---|---|
| `weight_reps` | 558 | Bench press |
| `reps` | 192 | Pull-up (weight can still be added) |
| `duration` | 107 | Plank |
| `distance_duration` | 18 | Treadmill running |
| `weight_duration` | 12 | Farmer's walk |

These types were worked out by rule from the source data, not checked one by one. Expect to correct a few.

**Access rules.** Every table has row level security. You can read the catalogue and only your own data. Signed-out visitors can read nothing. An exercise with history cannot be deleted, only archived.

**Without signal**

- The exercise list is cached on the phone. Supabase returns at most 1,000 rows per request by default and the catalogue is already 887, so load it in pages.
- The active workout is saved on the phone after every change.
- On finish it goes into an upload queue, which retries when the app opens or signal returns.
- The phone creates all ids, so uploading twice cannot create duplicates.
- One phone is the only writer, so there is no conflict handling.

## 7. Technical choices

| Concern | Choice |
|---|---|
| Project | `npx create-expo-app@latest --template default@sdk-58` |
| Navigation | Expo Router (included in the template) |
| Supabase client | `@supabase/supabase-js` |
| On-phone storage | `expo-sqlite` |
| State | React state and context; add a library only when it hurts |
| Styling | React Native `StyleSheet`, dark theme first |
| Tests | Unit tests for the upload queue and "last time" lookup |

Rule: only add libraries that work in Expo Go. Anything with its own native code needs a paid Apple account or a Mac.

## 8. Milestones

Each one ends with something you can check on the phone.

- [ ] **M0: prove the route.** Create the Supabase project and load the exercises (README). Create the app, sign in, show the exercise list in Expo Go. Publish it with `eas update`, shut down the PC, and open it on mobile data.
  **Then switch on flight mode, close the app fully and reopen it.** If either test fails, choose a fallback from section 3 before building more.
- [ ] **M1: exercises.** Search, filters, details, custom exercises, offline cache.
- [ ] **M2: log a workout.** Active workout saved on the phone, "last time" values, upload on finish.
  *Done when a full workout logged in flight mode appears once, and only once, in Supabase.*
- [ ] **M3: history.** List, detail, edit, delete, repeat.
- [ ] **M4: use it for two weeks.** Fix what annoys you, then pick from "Later".

## 9. Risks

| Risk | Plan |
|---|---|
| Published app will not open offline in Expo Go | Tested in M0, before anything else is built |
| Expo Go moves to a new SDK and the app stops opening | Upgrade with `npx expo install expo@latest --fix`; logged data is safe in Supabase |
| Supabase pauses after a quiet week | Resume it in the dashboard. Finished workouts wait in the phone's queue meanwhile |
| No automatic backups | Monthly: `npx supabase@3 db dump --remote --data-only -f backups/data.sql` (may need Docker), or CSV export from the dashboard |
| Expo Go becomes too limiting | Paid Apple account; same code, own app |

## 10. What has been tested

Both database files were run on a local Postgres 16 with a stand-in for Supabase's login. They have **not** been run on a real Supabase project yet.

- All 887 exercises load, and loading them twice changes nothing.
- One user cannot read or change another user's workouts.
- The built-in exercises cannot be changed from the app.
- Signed-out access is refused.
- Uploading the same set twice stores it once.
- Deleting an account removes its workouts and custom exercises.

## 11. Sources

- Expo: [free vs paid Apple account](https://expo.dev/blog/apple-developer-program-explained-free-vs-paid), [Expo Go versions](https://docs.expo.dev/troubleshooting/expo-go-version-mismatch/), [Expo Go sign-in](https://docs.expo.dev/troubleshooting/expo-go-sign-in-required/), [opening published updates in Expo Go](https://expo.dev/changelog/expo-go-loading-changes-may-2026), [pricing](https://expo.dev/pricing)
- Supabase: [pricing](https://supabase.com/pricing), [pausing](https://supabase.com/docs/guides/platform/free-project-pausing), [table access change](https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically), [command line workflow](https://supabase.com/docs/guides/local-development/cli-workflows)
- Neon: [Neon vs Supabase free plans](https://neon.com/guides/neon-vs-supabase-free-plan) (written by Neon)
- Exercises: [free-exercise-db](https://github.com/yuhonas/free-exercise-db)
