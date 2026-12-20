# FitnessTracker: spec and plan

Written 16 December 2026, updated 20 December 2026 (suggested weights: factors by movement, for isolation exercises and for known outliers, from your own 13 cases; a workout left alone for 4 hours ends by itself; the saved-workout editor drags exercises and says Delete, not Archive; averages and suggested weights built (M4); − Set; one rest length in the exercise menu; Finish at the end of the workout; editing past workouts; no break timer on the Workout tab; Save as workout, rest-pause pause, per-exercise unit and keeping the screen awake built; superset rail, full rest view and floating break pill built; gestures built (drag cards, swipe a set away, pull the header down, drag the break pill); timers, supersets, suggested weights, history calendar, exercise guidance, alternatives, tests and evals first, design system, saved workouts, drop and rest-pause sets, moving and minimising, exercise categories, substitutions, programs, importing plans from Excel and CSV, sharing, free distribution as open source, no accounts: everything on the device, metric and imperial swap). Prices and limits were checked on those days and can change.

## 1. Goal

Log a gym workout on an iPhone faster than in a notes app, and always see last time's numbers while doing it.

Free and open source: anyone can put it on their phone without an app store and without paying (4.15).

**Assumptions** (correct these before milestone 1 if they are wrong)

- You are the first user and the defaults are tuned for you, but anyone can use it; each person's data is their own (4.15).
- Mostly strength training, with some cardio and stretching.
- Metric or imperial, swapped any time (4.16). The starting unit is guessed from the phone's region.
- Windows PC, no Mac, and no wish to pay Apple 99 USD a year. No app store for anyone else either.
- **No accounts at all:** no sign-up, no sign-in, no email, no password. The app works on the device it is installed on and keeps everything there (section 6).

## 2. Decisions

### App: Expo (React Native, TypeScript)

| Option | Verdict |
|---|---|
| **Expo + Expo Go** | **Chosen.** Works from Windows, runs on a real iPhone, no Apple account, and can become a proper App Store app later without a rewrite. |
| Web app added to the Home Screen | Good fallback. Free and independent of Expo Go, but weaker for timers, haptics and offline use. Expo can export one from the same code. |
| Swift / SwiftUI | Best iPhone feel, but needs a Mac. |
| Flutter | Also needs macOS to build for iPhone, and has no official equivalent of Expo Go. |

### Database: on the device

| Option | Cost | Verdict |
|---|---|---|
| **On the device (SQLite)** | Free | **Chosen (17 December 2026).** No accounts, no sign-up, no server to set up, pay for or keep awake. Works without signal by design. Backups are files you export (section 6) |
| Supabase | Free plan: 500 MB, pauses after a quiet week | **Later, optional:** a backup and sync server you run yourself, which collaboration (4.14) would also need. The Postgres migrations and tests in `supabase/` stay as the reference schema the device database mirrors |
| Neon, Firebase | Free plans | Not needed while nothing leaves the device |

The exercise catalogue (about 2 MB) ships inside the app, so the first start needs no download.

**Device ID.** On first start the app creates a random installation ID and keeps it in the device database. Every workout, set, saved workout and program is stamped with it, so a backup restored on a new phone, or merged with another, keeps track of where each record came from and never duplicates it. It is not a hardware ID: the iPhone web app has none, Apple's and Android's IDs change on reinstall or reset anyway, and a hardware ID would be a tracking identifier. Previous workouts are remembered because they are in the device's database; the ID never leaves the phone except inside a backup file.

**What "only on this device" means:** deleting the app (or clearing the web app's site data) deletes its data. A backup file is the way to keep it and to move to a new phone.

### Exercises: free-exercise-db

887 exercises with muscles, equipment, level and instructions. The text is public domain.

**Its images are left out on purpose.** The project's own README warns not to assume the images are public domain. v1 is text only.

### Distribution: no app stores

| Phone | Route | Cost |
|---|---|---|
| iPhone (everyone) | The web app from the same code, added to the Home Screen | Free |
| Android (everyone) | A signed APK from GitHub Releases, or the web app | Free; Google's developer verification applies to the APK (4.15) |
| Your iPhone while building | Expo Go | Free |

The details and limits are in 4.15. Collaboration (4.14) needs a server, so it is Later.

## 3. How it runs on your iPhone while building it

How other people get the finished app is in 4.15.

The Expo account below is only for you as the developer (and for invited testers, 4.15). People who use the app never make an account.

| When | How | PC needed? |
|---|---|---|
| Developing | `npx expo start` on the PC, scan the QR code. Sign in to the same Expo account on the PC and in Expo Go. | Yes |
| At the gym | Publish with `eas update`, then open the project from your account inside Expo Go. | No |
| Later, if wanted | Paid Apple account: own icon, TestFlight, no Expo Go. | No |

Know these before starting:

- **The app lives inside Expo Go**, without its own Home Screen icon.
- **Expo Go supports only the newest Expo version.** When it moves to SDK 59, this project must be upgraded before it opens again. Expect this a few times a year.
- **The gym route is the biggest unknown.** Expo's documents allow opening your own published updates in Expo Go, but they do not promise it works with no signal. Milestone 1 tests this first, before any feature is built. If it fails, switch to the Home Screen web app, or pay Apple.

## 4. Features

### v1

1. **No sign-in:** the app opens straight on the Workout tab. Everything stays on this device; **Backup** exports it all to one file and restores it (section 6).
2. **Exercise list:** grouped by body part; search by name, filter by movement, equipment and muscle; read instructions (4.10).
3. **How to do it:** a YouTube link for every exercise, and a short "feel it" text on where and how to feel it most (4.5).
4. **Alternatives and substitutions:** other exercises with the same movement and muscles, and **Swap** mid-workout or in a plan, for this workout only or from now on (4.6, 4.11).
5. **Custom exercises:** add, edit, archive.
6. **Log a workout:** start, add exercises, log sets, finish. Each exercise shows last time's sets and pre-fills them.
7. **Rest timer** between sets, and a separate **break timer** (4.1).
8. **Supersets:** link exercises in a workout and do them in rounds (4.2).
9. **Averages and a suggested starting weight** when you start an exercise, even one you have never done (4.3).
10. **Repeat a past workout** as the starting point for a new one.
11. **History as a calendar:** a month view of the days you trained; open, edit (every number, exercises, date and time), delete (4.4).
12. **Saved workouts:** your workout types (Push A, Pull A, Legs…) with their exercises, order, supersets and set kinds, started in one tap (4.7).
13. **Drop sets, rest-pause sets and a past-failure counter** (4.8).
14. **Move and minimise:** drag exercises and saved workouts into a new order; shrink the active workout to a bar and use the rest of the app (4.9).
15. **Works without signal** during a workout (section 6).
16. **Programs:** multi-week plans in blocks, weeks and days, each exercise with sets, rep range, RIR, rest, technique and substitutes (4.12).
17. **Import a plan from Excel or CSV,** messy coaching spreadsheets included. Large files are streamed, never loaded whole (4.13).
18. **Share a copy** of a workout or program by link or file; no server involved (4.14).
19. **Free for anyone:** a web app for iPhone and an APK for Android, no store, no fees, no accounts (4.15).
20. **Metric or imperial:** swap the whole app between kg and km, and lb and mi, any time, even mid-workout; or one exercise only, for lb dumbbells in a kg gym (4.16).

### Later

Progress charts and personal records, CSV export, body weight, Apple Health (needs a paid Apple account or a Mac), a hand-tagged load curve (where each exercise is hardest) to sharpen alternatives, a light theme, importing numbers already logged in a spreadsheet as history, exporting a program back to CSV, an optional backup and sync server you run yourself (anonymous per device: still no email or password), live collaboration (4.14), a server push for the rest alert on a locked iPhone.

### 4.1 Rest timer and break timer

**Rest timer**

- Starts by itself when you log a set. It can be turned off in settings.
- Shows as a **compact one-row bar** along the bottom of the active workout: the countdown, a thin draining line, small **−15**, **+15**, **Skip** buttons (44 pt, Apple's minimum). Tap the countdown for a full view with large digits and what is next; tap again to shrink. The app remembers which you prefer. The buttons change only the rest that is running.
- **Different rest after each set.** Between every two set rows sits a small rest chip, and each gap can have its own length: for example 1:00 after a warm-up, 2:00 after set 1, 3:00 after a heavy last set. Tap a chip to change just that gap. Finished gaps show the rest you actually took.
- How long a gap is, first match wins: the value you set on that gap; the same gap last time you did this exercise (or in the saved workout); for a warm-up, your warm-up rest (60 s to start with); the exercise's rest; your default (90 s to start with).
- **Rest 2:00 after every set** in the exercise's menu sets every gap of that exercise to 2:00 at once; other lengths are set per gap with its chip. The next workout starts from the same pattern.
- When it ends: a vibration and a sound if the app is open, a notification if the phone is locked or the app is in the background.
- It counts to a fixed end time, so locking the phone or switching apps does not upset it.

**Break timer**

- A **Timer** button (⏱) in the active workout's header. The Workout tab has none: a break is taken during a workout.
- Count down (1, 2, 3 or 5 minutes, or any time you type), or count up like a stopwatch.
- Separate from the rest timer; both can run at once. Not saved.
- **Minimise** (or swipe the sheet down while it runs) shrinks it to a small floating pill with a ring and the time, bottom right above the tab bar, so you can keep logging. Drag it to any corner; tap it to open the sheet again. When a countdown ends the pill turns yellow and says *Break over*, with the same alert as the rest timer.

**Rest you actually took** is worked out from the time each set was logged. It shows on the workout detail and needs no extra storage.

### 4.2 Supersets

- In the active workout, choose **Superset with…** on an exercise and pick one or more others. They move next to each other and are labelled A1, A2, then B1, B2 for the next superset.
- **Rounds:** after you log a set of A1, the app jumps to A2. Between exercises in a round there is no rest timer, unless you set a short pause in settings. After the last exercise of the round, the rest timer runs.
- A superset has one rest time, shared by its exercises.
- If one exercise has fewer sets, the later rounds carry on with the others.
- **Unlink** splits it again. Moving a superset moves all of its exercises.
- Repeating a past workout or starting a saved workout (4.7) keeps its supersets.

### 4.3 Averages and suggested starting weight

When you add an exercise to a workout, its card stays plain: just its set rows.

**If you have done this exercise before**

- On the card: nothing extra. Each set row's **Previous** column shows last time's same set, and the planned kg and reps are pre-filled from it.
- On the exercise's page (and behind ⓘ on the card): the average of your last 5 sessions (working sets, reps and weight, warm-ups left out) and your best estimated one-rep max (e1RM).

**If you have not, estimate from similar exercises you have done**

Example: you have never done Machine Bench Press, but you bench 100 kg for 8. The app suggests about **120 kg × 8** and says where that came from.

1. **Find similar exercises with history.** To count, an exercise must be logged with weight and reps, push or pull the same way, and work at least one of the same main muscles. Score each one:

   | Match | Points |
   |---|---|
   | Main muscles in common (share of the two exercises' main muscles together) | up to 3 |
   | Same movement pattern (4.10) | 2 |
   | Other muscles in common, the same way | up to 1 |
   | Same mechanic (compound or isolation) | 1 |
   | Same kind of resistance (table below) | 1 |

   Keep the best 3. Ties go to the one done most recently.
2. **Strength on each.** The average of the best e1RM from its last 3 sessions. e1RM uses the Epley formula, weight × (1 + reps ÷ 30), from sets of 1 to 12 reps.
3. **Convert between kinds of resistance.** The same muscles move different numbers on a barbell, a machine and dumbbells. Each kind has a factor:

   | Kind | Equipment in the catalogue | Starting factor |
   |---|---|---|
   | Barbell | barbell, e-z curl bar | 1.0 |
   | Smith machine | machine, with Smith in the name | 1.0 |
   | Machine | machine | 1.2 (from your example: 120 on chest press ≈ 100 on bench) |
   | Cable | cable | 0.7 |
   | Dumbbell | dumbbell, kettlebells (weight of one) | 0.4 |
   | No estimate | body only, bands, other, and the rest | — |

   Some kinds differ by movement, since one dumbbell overhead is a bigger share of the barbell than on a bench:

   | Kind and movement | Starting factor |
   |---|---|
   | Dumbbell, vertical push (shoulder press) | 0.5 |
   | Dumbbell, elbow flexion (curls) | 0.5 |
   | Cable, horizontal pull (rows) | 0.9 |

   Two more factors apply on top of the kind, whichever kinds the two exercises are:

   - **Isolation: 0.45.** An isolation exercise moves 0.45 of a compound one (pec deck from bench press). Two isolation exercises cancel out.
   - **Load factors** for exercises that move far more or less than others of their kind and movement:

     | Exercise | Load factor |
     |---|---|
     | Leg press | 1.5 |
     | Hack squat | 0.9 |
     | Incline dumbbell press | 0.8 |
     | Cable rope overhead triceps extension | 0.85 |

   These come from your own 13 cases (20 December 2026), so they fit them by design. More of your real numbers (M7) are the real check.

   These starting factors are guesses. **Once you have logged two kinds for similar exercises, your own ratio replaces the guess** (the middle value of the ratios between your recent e1RMs, from pairs of exercises that score at least 5 together, either way round). Machines also differ from gym to gym, which is one more reason to let your own numbers take over. Your own ratio replaces only the kind factor: isolation and load factors still apply, and are left out when your ratio is worked out.
4. **Combine.** Estimated e1RM = the average of each similar exercise's e1RM × (target factor ÷ its factor), weighted by score. An exercise's factor is its kind factor × its isolation factor × its load factor.
5. **Turn it into a set.** Reps = the average reps from those exercises' recent sessions, rounded. Weight = e1RM ÷ (1 + reps ÷ 30), rounded down to your weight step (2.5 kg or 5 lb to start with).

Worked example: Bench Press best set 100 kg × 8 gives e1RM 126.7. Machine Bench Press shares all muscles, push, compound and the horizontal-push pattern, but not the kind of resistance: 7 points. 126.7 × 1.2 ÷ 1.0 = 152. For 8 reps: 152 ÷ 1.267 = 120 kg.

**How it shows:** "≈120 kg × 8 · from Bench Press (1 Dec) · machine factor 1.2, starting guess". It is a suggestion in grey: the inputs stay empty until you type or tap it. It is labelled **rough** when it relies on a starting guess (any starting, isolation or load factor) or when the best match scores under 5, otherwise **good**. Each factor used is named: "≈52.5 kg × 8 · from Bench Press (1 Dec) · machine factor 1.2, isolation 0.45, starting guess". If nothing qualifies, nothing is shown.

**Where it shows:** on the exercise page (*Your averages*, or *Suggested start* with its tag); as the line under each exercise in *Add exercise* ("Your average 3 sets · 100 kg × 8" or "≈120 kg × 8 · rough"); and in the set sheet of an empty set, where the suggested numbers are grey placeholders and **Use ≈120 kg × 8** fills them in. A set logged without reps is not a working set.

**Where it runs:** on the phone, from the session summaries it keeps (section 6), so it works without signal. It is plain TypeScript with unit tests.

### 4.4 History calendar

- The History tab opens on this month as a calendar. Weeks start on Monday (a setting).
- A day you trained has a dot; two or three workouts show two or three dots. Today has a ring.
- Tap a day: its workouts appear under the calendar with name, duration, number of exercises and total volume. Tap one to open its detail, which has **Edit**, **Repeat**, **Save as workout** and **Delete**.
- Arrows or a swipe change month; **Today** jumps back.
- Above the grid, the month in numbers: workouts, sets and time trained.
- A **List** switch shows the plain newest-first list instead.
- Days follow the phone's time zone, using each workout's start time.
- Built as a small component of our own rather than a library: a month grid is little code.

**Editing a past workout**

- **Edit** on a workout's detail, and on the summary right after Finish, opens it in the same exercise cards as the active workout. The header reads "Editing · Tue 15 Dec" with **Cancel** and **Save**.
- Nothing runs while you edit: no rest timer, no break timer, no alerts.
- Changes stay on the screen until **Save**. **Cancel** asks first when something changed. (The active workout is different: it saves after every change.)
- Every set in a past workout counts as done, so the tick is hidden and **+ Set** adds a done set.

| Part | What you can change |
|---|---|
| Workout | Name, date, start time, duration, notes |
| Exercises | Add, remove, **Swap** (its sets move to the new exercise, and the replaced one is recorded as in 4.11), Move up / Move down, superset with the next one, unlink |
| Sets | kg and reps (typed in your unit, stored in kg), **+ Set**, **− Set**, *Delete set* in a set's sheet, W / F / normal, **+ Drop**, **+ Mini-set**, partial reps under an F set |
| Whole workout | **Delete** (asks first, then an Undo toast), **Repeat**, **Save as workout** |

Rules:

- The date and start time cannot be in the future, and the duration is 1 minute to 24 hours. A new date moves the workout to that day in the calendar.
- When the date or start time changes, every set's logged time moves by the same amount, so the rest taken between sets stays as it was. Rest chips show the rest taken and cannot be edited.
- From the moment you save, last time, averages, suggested weights and the past-failure counter use the edited numbers.
- An edit never changes a saved workout or a program. To keep the edited version as a plan, use **Save as workout**. A program day stays done.
- The detail shows "Edited 18 Dec" after an edit.
- Only finished workouts are edited here. The running workout is changed in the active workout itself.

### 4.5 How to do it: video and "feel it"

Shown on the exercise detail, and behind an **ⓘ** on each exercise card in the active workout.

**YouTube link**

| Kind | Where it comes from | When |
|---|---|---|
| **Your pinned video** | You paste a link on the exercise. Stored per user, so it works for built-in exercises too. | Shown first when there is one |
| **Chosen video** | A link for each of the 60 most common built-in exercises (54), found by Claude on 17 December 2026: a how-to video whose title names the exercise, from a well-known form channel where one had a match. Each is checked to exist (YouTube oEmbed) but not watched yet: watch them and replace any you dislike (`src/data/videos.json`) | Shown when you have not pinned one |
| **Search** | Built from the name: `youtube.com/results?search_query=<name> exercise form` | Always there, so no exercise is left without a link |

- Opens in the YouTube app if it is installed, otherwise in an in-app browser (`expo-web-browser`). No embedded player: less code, and nothing to break in Expo Go.
- Every stored link is checked by the evals (section 8): it must be a YouTube address and the video must still exist.
- Without signal the button is still there, greyed, with "needs signal".

**Feel it**

A short block, separate from the catalogue's step-by-step instructions:

- **Feel it in:** one line naming where you should feel it, such as "Chest, mostly across the middle; not the front of the shoulders."
- **Cues:** two to four short cues for the mind-muscle connection, such as "Pin your shoulder blades back and down before you unrack", "Think of pushing your arms together, not the bar up".
- **Watch out:** one common mistake that moves the work to other muscles, such as "Elbows flared to 90°: shoulders take over."

Where the text comes from:

1. **Written** at no cost, without the API, in a Claude Code session on 17 December 2026: the 60 most common exercises one by one (`src/data/feel-it.common.json`); the other 827 assembled from a hand-written set of cues for each of the 30 movement patterns, naming each exercise's own muscles and adding a set-up cue for machines and cables (`scripts/draft-feel-it.mjs` → `src/data/feel-it.json`). Better texts for more exercises can replace pattern drafts over time.
2. **Checked** by the feel-it eval (section 8): all 887 pass the rules.
3. **Reviewed** by you, starting with the 60 most common exercises. Unreviewed text carries a small **draft** tag.
4. **Yours to change:** editing it saves your own copy on the exercise. Your copy always wins.

This is general technique guidance, not medical advice; the text must never tell you to push through pain.

### 4.6 Alternatives

Shown on the exercise detail, and as **Swap** on each exercise card in the active workout (for when the machine is taken).

- **Same movement, same kind of resistance.** Up to 5: the same movement pattern (4.10), at least one main muscle in common, and the same kind of resistance (barbell, Smith machine, machine, cable, dumbbell, body weight, bands). Ranked by the 4.3 score. Example: Machine Bench Press gives Leverage Chest Press, Leverage Decline Chest Press and Leverage Incline Chest Press.
- **Same movement, other equipment.** Up to 5 more, below: the best of each other kind first, then the second best of each. Example for Machine Bench Press: Smith Machine Bench Press, Barbell Bench Press, Bench Press with Bands, Decline Dumbbell Bench Press, Cable Chest Press.
- Each row shows whether you have done it, your average from 4.3, or a suggested weight if you have not.
- Archived exercises and the exercise itself are left out. Your custom exercises are included.
- **Swap** is the substitution in 4.11, which also offers a plan's own substitutes and your past swaps first.
- Body weight, bands and "other" get alternatives by movement and muscles alone, since their kind of resistance says little.

"Kind of resistance" here means the equipment type (4.10), because that is what the catalogue records. A finer tag for where an exercise is hardest (stretched, middle, squeezed) would sharpen this, but means tagging exercises by hand: listed under Later.

### 4.7 Saved workouts

The Workout tab opens on your saved workout types, so a normal gym day is one tap.

- **What one holds:** a name, its exercises in order, supersets, the rest time for each exercise, a target number of sets and a rep range, and each exercise's set kind (normal, drop set, rest-pause, section 4.8).
- **The list:** one card each with the name, the first three exercises and how many more, the count, when you last did it and its usual length, and small tags for *superset*, *drop set*, *rest-pause*. **Start** on each card; **Start empty workout** below.
- **Starting** one makes an active workout with all of the above, pre-filled from last time (or the suggested weight, 4.3). Changes you make during the workout stay in that workout; on finish the app asks once whether to **Update** the saved workout with them.
- **Making one:** **+ New** builds one from the exercise list; **Save as workout** on a finished or active workout makes one from it.
- **Changing:** tap a card to rename, add, remove or reorder exercises (drag them by the ≡ handle, 4.9) and change targets, set kinds and rest. **Duplicate** in its menu. **Delete** at the end of the editor asks first; the saved workout leaves the list, and workouts you did from it stay in History (it is hidden, not erased).
- **Order:** your own (drag, 4.9) or by when you last did each.
- Repeating a past workout (item 10) still works for one-offs.

### 4.8 Drop sets, rest-pause sets and past failure

**To failure.** Tap a set's number (or use its menu) to mark it taken to failure: **F** replaces the number, the way **W** marks a warm-up.

**Drop set**
- Mark a set as a drop set (its menu, or the exercise's set kind in a saved workout). Its top set is to failure.
- Straight after it, the next drop is suggested at your drop step below the previous weight: **25 % to start, a setting from 20 to 30 %**, rounded down to your weight step, with last time's reps. Example: 14 kg → 10 kg → 7.5 kg.
- Two drops to start; **+ Drop** adds more. No rest timer between drops; it runs after the last one.

**Rest-pause set**
- Mark a set as rest-pause. Its top set is to failure.
- Then a short pause counts down in the row: **15 s to start, a setting from 10 to 20 s**, with a vibration at the end. Then a mini-set at the same weight. Two mini-sets to start; **+ Mini-set** adds more. The full rest timer runs after the last one.

**Past-failure counter**
- Counts the reps you do past failure: every rep of a drop or a rest-pause mini-set, plus partial or forced reps you add with a big **+1 rep** button under any set marked F (− to undo).
- Shown as "F 18 past failure" under the exercise and on the workout summary, with the split (drops, mini-sets, partials) on tap.

**How these count**
- Last time, averages, e1RM and suggested weights (4.3) use the top set only. Drops and mini-sets would drag the averages down.
- Volume counts every drop and mini-set.
- The Previous column shows last time row by row: the top set, then each drop or mini-set on its own row.

### 4.9 Moving and minimising

**Moving**
- Every exercise card in the active workout has a ≡ handle. Press and hold it (or the card's header) and drag: the card lifts, a gap shows where it will land, the others slide aside.
- A superset moves as one. Drop a card onto a superset's bracket to join it; drag it out to leave.
- Saved workouts (4.7) and the exercises inside a saved workout move the same way. The saved-workout editor has only the drag, no Move up or Move down.
- Each card's menu also has **Move up** and **Move down**, for VoiceOver and for one hand.
- A move is undone with the Undo toast, never confirmed first. Set rows do not drag. **− Set** under the card removes the last set, with its drops and mini-sets (it asks first when that set is logged); any other set is deleted from its sheet (tap the set, then *Delete set*), and later by swiping it.

**A workout left alone ends**
- After **4 hours with no activity** (starting it, logging a set, or any change to it) the running workout ends by itself, so it does not keep the screen awake and run on overnight.
- It is finished at its last activity, so its length in History is right. One with nothing logged is discarded.
- The check runs when the app opens and every minute while it is open.

**Minimising the active workout**
- ▾ on the workout header, or swiping it down, shrinks the workout to a bar docked above the tab bar on every tab. You can look through History or Exercises while it runs.
- The bar is kept deliberately plain: the name and elapsed time on the left, and on the right the **one timer that is running**, labelled REST or BREAK. Nothing else.
- Tap the bar, or swipe it up, to open the workout again. Timers and alerts carry on either way.
- While the workout is minimised the break timer's pill (4.1) is hidden and its time shows on the bar instead, so only one thing sits at the bottom. If a rest and a break both run, the bar shows the rest, then the break once the rest ends.
- Only one active workout at a time: starting another offers to open the running one instead.

### 4.10 Exercise categories

free-exercise-db's own `category` is a style of training (strength, powerlifting, stretching…), not a place in a gym plan, and an audit on 17 December 2026 found mistakes in its other labels. Every exercise now also has three labels (migration `20261217130000_exercise_categories.sql`):

| Label | Values | How it is set |
|---|---|---|
| **Body part** | chest, back, shoulders, arms, legs, core, neck, full body (Olympic lifts, strongman), cardio | Worked out by the database from the first main muscle, so custom exercises get it too |
| **Movement pattern** | 30: horizontal and vertical push and pull, squat, lunge, hinge, hip extension, knee extension, knee flexion, hip abduction, hip adduction, calf raise, chest fly, shoulder raise, rear delt, shrug, elbow flexion, elbow extension, wrist, neck, core flexion, core rotation, core stability, olympic, carry, jump, cardio, mobility, other | Set for all 887 built-in exercises by name rules, then checked group by group by hand. 13 stay *other* (Turkish get-ups, halos, battle ropes and the like). You pick one for a custom exercise |
| **Kind of resistance** | barbell, smith, machine, cable, dumbbell, body weight, bands, other | Worked out by the database from the equipment; Smith machines are their own kind |

Counts: legs 245, arms 148, shoulders 121, back 108, core 93, chest 83, full body 56, cardio 25, neck 8.

**Fixed in the same migration** (found by the audit, each checked against the exercise's instructions):

- 9 flyes, curls and kickbacks marked compound → isolation; 3 rows marked isolation → compound.
- Good mornings marked push → pull, like the deadlifts; pec deck and bent press → push; Pallof presses → static.
- 5 wrong equipment values: EZ-bar exercises recorded as barbell, a Smith machine exercise as barbell, a band curl and a ball crunch as "other" and "body only".
- Frog hops moved from stretching to plyometrics; two static stretches changed from reps to time.
- Left alone: deadlift variants list different main muscles (lower back, hamstrings, quads). They now share the *hinge* pattern, which is what substitutions use.

**Where it shows:** the Exercises tab groups by body part (chips across the top), with filters for movement, equipment and muscle. The categories eval (section 8) checks a hand-labelled sample.

### 4.11 Substitute an exercise

For when the machine is taken, an exercise hurts, or a plan names something your gym does not have. **Swap** on each exercise card in the active workout; **Substitutes** on each exercise in a saved workout or program day.

**What it offers, in this order:**

1. **The plan's substitutes** for this exercise: from an imported plan's substitution columns, or ones you added.
2. **Your past swaps** for it: "used instead 3 times".
3. **Same movement, same kind of resistance**, then **same movement, other equipment** (4.6).

Each row shows your last numbers on it, or a suggested weight (4.3) if you have never done it. Search opens the full list.

**How far it reaches**, chosen after picking:

- **This workout only** (the default). The saved workout or program stays as it was.
- **From now on**: replaces it in the saved workout, or in every remaining week of the program. The old exercise becomes the first substitute, so swapping back is one tap.

**What is kept:** place in the order, superset, rest pattern, targets (sets, rep range, RIR) and set kinds. Sets already logged stay with the old exercise; the remaining rows are re-filled from the new exercise's last time, or its suggestion.

**History:** the workout records which exercise was replaced. The new exercise's numbers are its own, and the program view shows "Pec Deck → Cable Flye" on that day. A swap never mixes two exercises' numbers into one average.

**Choice slots:** a plan line like "Squat (your choice)", with the options in its note, asks which one when the workout starts and remembers the answer for next time.

### 4.12 Programs

A program is a multi-week plan: blocks (*Intro*, *Block 1*, *Deload*…), weeks, and days in order, each day a workout or a rest day. An imported spreadsheet becomes one (4.13); you can also build one from saved workouts.

- **Each exercise in a day holds**, beyond what a saved workout holds (4.7): warm-up sets (a number or a range), working sets, rep range, target effort per set as **RIR** (reps in reserve; a sheet's RPE becomes RIR = 10 − RPE), rest as a range ("2–3 min" starts the timer at 2:00 and shows the range), the last-set technique, substitutes (4.11), a note, and whether it is optional.
- **Last-set techniques** become the set kinds the app already has: *drop sets* → a drop set (4.8) with the count and percentage given; *myo-reps* and *rest-pause* → a rest-pause set; *lengthened partials* → partial reps on the past-failure counter (4.8); a *static hold* → a timed hold after the last rep. Anything else is kept as text on the exercise.
- **The Workout tab** shows the next day ("Week 3 · Upper 2") with **Start**, above the saved workouts. Finishing a day moves to the next; you can skip, repeat or jump to any day. Rest days are a line, not a card.
- **Progress:** weeks as rows, days as cells, finished days ticked, swaps marked.
- The planned RIR shows small in each set row's header; it never fills anything in by itself.

### 4.13 Import a plan from Excel or CSV

**What it reads:**

- **Files:** `.xlsx` and `.csv`, also `.tsv` and `.txt` separated by tabs or semicolons.
- **Where from:** picked from Files on the phone, shared to the app from another app, or a **Google Sheets link** shared as "anyone with the link". The app downloads the sheet as `.xlsx`, so a link needs signal.
- **Refused:** old `.xls` and Numbers files, with "Save it as .xlsx or CSV first".
- **Limits:** up to **50 MB** and **200,000 rows**.

**What it makes:** a program (4.12), or custom exercises if the file is only a list of exercises. Nothing is saved until you confirm the preview, and then all of it is saved at once.

**Streaming: the file is never read into memory whole.**

- The phone reads it in **256 KB chunks** through `expo-file-system`'s file handle (`File.open()`, then `readBytes`).
- **CSV** goes through our own streaming tokenizer. It handles quoted fields, quotes and line breaks inside quotes, and a field split across two chunks. It finds the character set from the first bytes (UTF-8 with or without BOM, UTF-16), the separator from the first lines (comma, semicolon, tab), and understands decimal commas.
- **XLSX** is a zip of XML files. `fflate`'s streaming unzip inflates each part as the chunks arrive, and a streaming XML reader (`saxes`) turns the sheet's XML into rows one at a time.
- Only the shared-strings table, the number formats (to tell which numbers are dates) and the merged-cell ranges are kept whole. Files where those pass 20 MB are refused.
- **Responsiveness:** rows go to the next stage in batches of 500, and the parser yields to the screen between batches. A progress bar shows the bytes read. **Cancel** stops within one chunk and leaves nothing behind.
- **Memory:** peak memory stays under about 50 MB for the largest allowed file. A test checks it (section 8).
- **One parser:** the same TypeScript parser runs on the phone and in the tests. It takes an async stream of byte chunks, which the tests feed from Node's file streams.

**Layouts it recognises.** One reader for every file: the file becomes a grid of cells per sheet, then each layout below is tried and scored, and the best fit wins.

| Layout | How it is spotted | Typical source |
|---|---|---|
| One row per exercise | One header row, then exercise rows | The plan template below; most hand-made plans |
| One row per set | The same exercise on consecutive rows with a set number column | Exports from other logging apps |
| Weeks stacked down the sheet | The header repeats, with "Week N" or "Block" rows between | Your 12-week example |
| Weeks across the sheet | Week 1, Week 2… as column headers, with "3x8 @70%" in the cells | Percentage-based plans |
| One tab per week or per day | Sheet names like "Week 1" or "Day A" | Become weeks or days, in tab order |
| A plain list | One column of lines like "A1. Bench 3x8" | Notes pasted and saved as CSV |
| Only exercises, no plan | Names with no sets or reps | Offered as custom exercises |

Compact notation in a cell is read too: "4×6-8 @ RPE 8", "3x10/side", "75%" (the preview asks for your max on those lifts and works out the weight, or keeps the percentage), "A1"/"SS" for supersets. Colours, comments, images and hidden rows are ignored, and the preview says so.

**Readability: a very bad layout is refused.** After reading, the importer scores how much of the sheet it understood.

- **Readability** is the share of non-empty cells it could place: as a header, a block, week or day label, a rest day, or a value read into a field of an exercise it found. Notes (rows holding only one long text) count on neither side, so a sheet that is all notes scores 0 %.
- **Under 10 %: refused.** Nothing is created. The screen says how much was read, gives the main reasons ("No header row found", "No exercise names recognised", "Sets and reps could not be told apart"), and shows the easy structure below with **Save template** (CSV and XLSX, to Files) so the plan can be copied into it and imported again.
- **Also refused, whatever the score:** no exercise rows at all, or neither a sets nor a reps column.
- **10 % to 60 %:** the preview opens on the raw grid with the unread cells marked, to map columns and rows by hand first.
- **60 % and over:** the normal preview.
- The score shows on every preview ("92 % of this sheet read").

**The easy structure** (the "FitnessTracker plan CSV"; the full example is [`docs/plan-template.csv`](plan-template.csv), and the app offers the same file):

| program | week | day | order | exercise | sets | reps | weight (kg) | rir | rest | technique | superset | substitutes | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Upper Lower | 1 | Upper A | 1 | Barbell Bench Press - Medium Grip | 3 | 6-8 | 80 | 2 | 2-3 min | | | Dumbbell Bench Press; Machine Bench Press | Pause on the chest |
| Upper Lower | 1 | Upper A | 5 | Side Lateral Raise | 3 | 12-15 | 10 | 0 | 60 s | drop set | A | | |
| Upper Lower | 1 | Upper A | 6 | Face Pull | 3 | 12-15 | | 1 | 60 s | | A | | |
| Upper Lower | 1 | Rest | | | | | | | | | | | |

Rules that make it easy to read: one header row; one row per exercise per day; program, week and day written on every row (no merged cells); a day called "Rest" is a rest day; ranges with a hyphen ("6-8"); rest as "90 s", "2 min" or "2-3 min"; the weight's unit in its header, "weight (kg)" or "weight (lb)", and the column may be left empty; supersets share a letter; substitutes separated by ";". Only `week`, `day`, `exercise` and `sets` or `reps` are required. In Excel, format the reps column as Text before typing, or it turns "6-8" into a date (the importer copes, but other programs may not).

**Reading a messy sheet.** Coaching spreadsheets are laid out for people, not programs. The example you gave (12 weeks on one sheet) has all of these:

| In the sheet | What the importer does |
|---|---|
| Title, copyright and long notes above the table | Rows outside a table become the program's notes |
| Headers stacked over two or three rows ("Tracking Load and Reps" › "Set 1" › "Load") | Stacked header rows are joined into one name per column |
| Merged cells (a day's name across its rows) | The value is copied to every cell of the range |
| A day's name only on its first exercise | Carried down until the next name |
| "Block 1", "Intro Week", "Deload Week" rows, and the header repeated for every week | Blocks and weeks; repeated headers are recognised and skipped |
| "Rest Day" rows | Rest days |
| **Ranges Excel turned into dates**: "6-8" stored as 8 June and shown as "6-8" by an `m-d` format | In sets, reps, warm-up and RIR columns, a date is read back as the range its format displays |
| "N/A", "-", empty | No value |
| "2.0" sets | 2 |
| Weights in lb ("Load (lbs)", "185 lb") or kg | Converted to your Units setting: lb → kg if you use metric (nearest 0.5 kg); kept in lb if you use imperial. kg in a file is likewise kept for metric and converted to lb (nearest 1 lb) for imperial. A weight with no unit takes the unit of the file's other weights, else your setting. The preview shows each conversion ("185 lb → 84 kg") |
| "3-5 min", "2–3 min", "90 s", "1:30" | Rest in seconds, as a range |
| "8-10", "8–10", "10/side", "AMRAP", "30 sec" | A rep range, per side, as many as possible, or a time |
| RIR per set in its own columns ("RIR (Set 1)", "RIR (Set 2)"), "~1", "0-1", or RPE | A target RIR per set |
| A technique column ("Two Drop Sets (~25% per)", "Myo-reps", "Lengthened Partials") | Set kinds (4.12) |
| Two substitution columns, "See Notes", "N/A" | Substitutes (4.11); "See Notes" points to the note |
| "Squat (Your Choice)" with the options in its note | A choice slot (4.11) |
| "(optional)" after a name | An optional exercise |
| Empty columns for logging load and reps | Ignored. Importing numbers already logged there is listed under Later |

**Recognising columns:** each header is scored against a dictionary of names (exercise, movement; sets, working sets; reps, rep range; rest; RIR, RPE; load, weight, kg; technique; substitution, alternative, swap; notes; warm-up; superset or A1/B1 labels) and against its values: a column of "1-2 min" is rest whatever its header says. The preview shows what each column was read as and lets you change it. A correction is remembered for files with the same headers.

**Matching exercise names**, once per distinct name:

1. **Your earlier answers:** a name you matched before is reused.
2. **Exact, after tidying:**
   - Case and plurals are ignored.
   - Abbreviations are expanded: "DB" → dumbbell, "BB" → barbell, "EZ" → e-z bar, "RDL" → Romanian deadlift, "1-Arm" → one-arm.
   - Word order doesn't matter.
   - Text in brackets is kept apart: "Pull-Up (Wide Grip)" → Pull-Up, with "wide grip" as a note.
3. **Likely:** the words mostly overlap, and the movement pattern and equipment worked out from them (4.10) agree. One tap confirms it.
4. **Pick one:** otherwise the three best candidates, search, or **Create custom exercise** with name, equipment and pattern pre-filled.

A name is never matched without asking to an exercise of another pattern or kind of resistance.

**The preview:**
- **What it shows:** the program name, its blocks and weeks, a list of days, and what needs you ("4 names to match", "Rep ranges in column F looked like dates and were read as ranges").
- **Saving:** fix those, then **Create program**.

**Your file stays yours.**
- **Where it is kept:** the program stays on this device; the file is not kept.
- **Copyright:** paid programs are copyrighted, so the importer is for your own copy. Such files never go into the public repository or its tests (section 8).

**Plans written by hand** are best typed straight into the easy structure above.

### 4.14 Sharing and collaboration

Nothing is shared unless you share it. Two ways, for different needs:

**Share a copy** (v1; needs no server and no account)

- **What:** a saved workout, a program, or a finished workout.
- **How:** **Share** in its menu gives a link and a file. The link carries the workout or program itself, compressed into the part after `#`, which browsers never send to any server. Opening it shows a read-only page in the web app with **Add to my workouts**. Programs too large for a link (over about 50 KB compressed) are shared as a file.
- **What goes with it:** the exercises, order, supersets, targets, rest, techniques, substitutes and notes. Never your logged numbers, unless you share a finished workout, which is its numbers.
- **Custom exercises** travel inside the share and are added as custom exercises on the other side, matched first against their catalogue (4.13).
- The copy is independent: later changes on either side stay on that side.

**Collaborate: Later, not in v1.** It needs a shared server and a way to tell people apart, and v1 has neither (no accounts, section 2). The design, for when it comes:

- **Invite** people to a saved workout or a program as **viewer** (sees it, can copy it, starts workouts from it) or **editor** (also changes it). Invites are a link or a code, with an expiry (7 days to start) and a use limit; you can revoke them.
- **Live edits:** changes made by editors appear on everyone's phone within seconds (Supabase Realtime), each marked with who made it and when ("changed by Sam · 2 min ago").
- **Each person logs their own workouts.** Starting a shared program day creates *your* workout; your numbers stay yours.
- **Sharing your logs is a separate, per-program choice:** *Show my logs to this program's editors*. Off to start. With it on, editors see your sessions for that program's days (a coach and their athletes, or training partners comparing).
- **Offline:** edits made without signal are sent when it returns. If two people changed the same field, the later edit wins and the other appears in the program's **Activity** list, where any change can be restored.
- **Activity:** every change to a shared item (who, what, when), kept for 90 days. Restoring is itself a change.
- **Leaving or being removed:** you are offered a copy to keep. The owner can transfer ownership; deleting the item removes it for everyone after a warning naming them.
- **Ownership:** the creator owns it. Owners manage members; editors cannot invite unless the owner allows it.

**Not planned for now:** training together live (seeing each other's sets during a workout), comments, public profiles, discovery of other people's programs.

### 4.15 Open source and free for anyone

The app is free and open source, and installs on a phone without any app store and without anyone paying.

**How people get it**

| Phone | Route | What the person does |
|---|---|---|
| **iPhone** | The **web app**: the same code built for the web, hosted free, added to the Home Screen | Open the link in Safari → Share → Add to Home Screen. It opens full screen with its own icon and works offline |
| **Android** | An **APK** from the project's GitHub Releases, built and signed by GitHub Actions | Download and install it. Updates: the app checks GitHub for a new release and offers it; Obtainium also works |
| **Android, alternative** | The same web app | As on iPhone, from Chrome |
| **Your phone while developing** | Expo Go (section 3) | As now |

**Why not native on iPhone:** every native route to someone else's iPhone needs the 99 USD a year Apple account: the App Store, TestFlight and the EU's alternative app marketplaces alike. Self-signed sideloading with a free Apple ID expires every 7 days. Expo Go cannot be used either: since May 2026 it only opens projects of their owner or the owner's organisation.

**Test versions on iPhone**, before or between releases, without paying Apple:

| Route | Who | How | Limits |
|---|---|---|---|
| **Web app beta** | Anyone with the link | Cloudflare Pages gives every branch its own address; a `beta` branch is the test version, added to the Home Screen next to the normal one | Its data is separate from the normal web app's; move it with a backup file. Same web-app limits as below |
| **Expo Go, as members** | A small group you invite | Move the project into a free Expo organisation and invite testers (they need an Expo account; members are unlimited on the free plan). They install Expo Go from the App Store, sign in and open the project; `eas update` to a `beta` branch reaches them | Expo Go only opens projects of an organisation you belong to (May 2026), so this is for people you know, not the public. Free plan: updates reach 1,000 monthly active users. Testers must keep Expo Go current with the project's SDK. The full native app: notifications and haptics work |
| TestFlight | — | Needs the paid Apple account | Not used |

**What the web app on iPhone can and cannot do**

| Works | Does not |
|---|---|
| Offline after the first visit (service worker); data in the phone's storage | Run code while the phone is locked or the app is in the background |
| Home Screen icon, full screen | Local notifications: a rest timer alert with the phone locked needs a push from a server (below) |
| Keep the screen awake during a workout (Screen Wake Lock) | Vibration (Safari has no vibration API): the alert is sound and colour |
| Web push, but only from a server (none in v1) | Install prompts: the person adds it by hand; the site shows how |

**Rest alert on the web app:** v1 has no server, so the screen stays awake during a workout and the alert sounds when the time is up. A locked iPhone would need a push from a server (Later). On the Android APK, local notifications work as planned (4.1).

**Android's developer verification:** Google now requires apps installed outside the Play Store to come from a verified developer: enforced in Brazil, Indonesia, Singapore and Thailand since September 2026 and worldwide from 2027. Unverified apps can still be installed through Android's one-time *advanced flow* (developer options, a restart and a 24-hour wait) or with ADB. Before the first public release, register the project's signing key with Google's verification; check the rules and fees then (developer.android.com/developer-verification), as they have been changing. The web app is unaffected.

**One code base for all three:** Expo already builds for the web (React Native for Web). What differs on the web:

| Part | Phone (Expo Go, APK) | Web app |
|---|---|---|
| On-phone database | `expo-sqlite` | `expo-sqlite` for web (alpha; needs the COOP and COEP headers, so the host must let us set headers). Fallback if it proves unreliable in M1: IndexedDB behind the same storage interface |
| Rest timer alert | Local notification, vibration | Screen kept awake, sound |
| Haptics | `expo-haptics` | None |
| File import (4.13) | `expo-file-system` file handle | The browser's `File.stream()`; the same parser |
| Hosting | — | Cloudflare Pages (free, allows custom headers); GitHub Pages cannot set headers |

**Where the data lives:** on the device, for everyone (section 2). No accounts, no sign-up, no server, nothing to choose on first start. Each person backs up with an export file; Android's own Auto Backup also copies the APK's data to the person's Google account if they have it on. A public server run by the project is not planned: it would cost money and make the project responsible for other people's health data.

**What the project publishes**

- The app's code, the database migrations and their tests, unit tests, eval cases, generated import test files, the design tokens and the plan template.
- **Not:** secrets (`.env`), anyone's data, paid programs (`imports/private/` is git-ignored), the service-role key.
- **Exercise data:** free-exercise-db's text is public domain; its images stay out (section 2).
- **Licence:** MIT (`LICENSE`), decided 17 December 2026. The exercise data keeps its own licence (Unlicense).
- **Privacy:** no analytics, no ads, no tracking, no accounts. Data never leaves the phone except in a backup file the person exports or a copy they share. A short privacy note in the README and in the app says so.
- **Releases:** each version tag makes GitHub Actions run the checks, build the signed APK and the web app, publish the APK with its checksum, and deploy the web app. A changelog per release.
- **Design system:** the Claude design system stays the place to design; its `tokens.json` is copied into the repository (`src/design`) so anyone can build the app.

### 4.16 Metric and imperial swap

Swap the whole app between **metric** (kg, km) and **imperial** (lb, mi) at any time. Nothing stored changes, so swapping back shows exactly what was there.

**Where to swap**

- **Settings → Units:** a two-way switch, *Metric · kg, km* or *Imperial · lb, mi*. Under it, **Set separately** lets weight and distance differ (lb for lifting, km for running).
- **In a workout:** tap the **kg** (or **lb**) column header of any exercise card. A small menu offers **Show everything in lb** and **Only this exercise in lb**. Two taps, so it never swaps by accident.
- **Only this exercise:** for gear in the other unit, such as lb dumbbells in a kg gym. That exercise's card shows its unit in the header ("lb") and keeps it until you change it back. Its history, averages and suggestions show in that unit too.

**The starting unit**, with no question asked on first start:

1. The phone's own setting, where the app can read it (`expo-localization` on iPhone and Android in Expo Go and the APK).
2. On the web app the browser does not say, so the region in its language decides: United States, Liberia and Myanmar start imperial.
3. Otherwise metric.

**What changes when you swap**

| Where | Shown as |
|---|---|
| Previous column, history, averages, e1RM, volume | The exact conversion, to one decimal and without a trailing ".0": 100 kg → 220.5 lb |
| Planned weight pre-filled from last time or a suggestion | Rounded to your weight step in the new unit, because plates and stacks come in steps: 100 kg → 220 lb with a 5 lb step |
| A number you are typing | Converted as it stands; sets already logged stay as logged |
| Weight step | Each unit keeps its own: 2.5 kg and 5 lb to start, both changeable |
| Drop-set weights (4.8) | Worked out in the shown unit and rounded down to its step |
| Distances | km ↔ mi, to two decimals |
| Body weight, plate-free exercises | Unchanged: no weight shown |
| Imports (4.13), backups, shared copies (4.14) | Imports convert to your unit; backups and shares carry kg, and the other side sees its own unit |

**Under the hood:** weights are stored in kg and distances in metres, as in section 5's Units note. A weight typed in lb is stored precisely enough to show back exactly as typed (tested from 0.5 to 2,000 lb in 0.5 lb steps). VoiceOver reads the unit in full ("220 pounds").

### Not planned

Public social features (feeds, likes, discovering strangers' programs), calorie tracking. Coaching is possible through shared programs (4.14) but gets no features of its own.

## 5. Screens

```
Tabs:  Workout             History              Exercises
         |                    |                     |
      Program: next day    Month calendar        Body parts, search
      Saved workouts       (or List)             + filters
      Start empty             |                     |
      Repeat last             |                  Exercise detail
         |                 Day's workouts        (instructions, video,
      Active workout          |                   feel it, alternatives,
       - rest timer bar    Workout detail         past sets, averages)
       - break timer       (with rest taken)        |
                           Edit, Repeat, Save as
                           workout, Delete
       - supersets                               New custom exercise
       - drop / rest-pause sets, past failure
       - ⓘ how to, Swap (4.11), move (drag)
       - ▾ minimise → bar above the tabs
         |
      Add exercise (with averages or suggested weight)

      Saved workout editor (exercises, order, targets, set kinds, substitutes)
      Share (link, file) · Members (invite, roles) · Activity
      Shared with me
      Program progress (weeks × days)
      Import: file or link → reading (progress, Cancel)
              → columns and names to check → preview → Create program
```

Active workout is the screen that matters. Rules: log a repeated set in **one tap**, large number inputs, usable with one hand. The rest timer bar must never cover the button that logs the next set.

**Set rows** have four columns: **Set** (number, or W for warm-up, F for to failure), **Previous** (last time's kg × reps), **kg** and **Reps** (planned, editable), then the tick that logs the set. A small header row names them. No summary sentences on the card.

**Settings** (a gear on the Workout tab): **backup** (export now, restore from a file, monthly reminder), **units** (metric or imperial, or weight and distance separately; 4.16), default rest, warm-up rest, pause inside a superset, start the rest timer by itself, weight step (in your unit), first day of the week, drop step (20 to 30 %), rest-pause pause (10 to 20 s), **colour-blind safe colours** (section 9).

**Units** (the swap itself is 4.16). Every weight and distance shows in your unit, and you type in your unit. Underneath, weights are stored in kg as now, to two decimals, which is enough for a weight typed in lb to show back exactly (185 lb is stored as 83.91 kg and shown as 185 lb). Averages, e1RM and suggestions are worked out in kg and shown in your unit; equipment factors have no unit. The weight step is in your unit: 2.5 kg or 5 lb to start. Changing the setting later only changes what you see, never what is stored.

## 6. Data

Everything lives in the device's SQLite database (`expo-sqlite`; on the web app, its web build or IndexedDB, 4.15). The tables below mirror the Postgres schema in `supabase/migrations`, which stays as the reference and as the base for the optional server later. On the device there is one person, so tables carry `device_id` (section 2) instead of a user, and there are no access rules.

```mermaid
erDiagram
  DEVICE ||--o{ WORKOUTS : logs
  DEVICE ||--o{ EXERCISES : "adds custom"
  WORKOUTS ||--o{ WORKOUT_EXERCISES : contains
  EXERCISES ||--o{ WORKOUT_EXERCISES : "used in"
  WORKOUT_EXERCISES ||--o{ SETS : has
```

| Table | Holds |
|---|---|
| `exercises` | Built-in rows (`user_id` empty, read-only) and your own; body part, movement pattern and kind of resistance (4.10) |
| `workouts` | Start, finish, name, notes |
| `workout_exercises` | Which exercises, in which order, rest time (s), superset group |
| `sets` | Reps, weight (kg), time (s), distance (m), warm-up flag, time logged |
| `user_settings` | One row each: default rest, superset pause, timer auto-start, weight step, first day of the week |
| `exercise_session_stats` (view) | One row per exercise per finished workout: working sets, average reps and weight, top weight, best e1RM, volume. Worked out on the device (`exerciseHistory`), not stored |

Session stats are worked out on the device from the finished workouts when a screen needs them (no table, so an edited or restored workout can never leave a stale summary), so averages and suggestions (4.3) need no signal.

**Planned for M2** (a new migration, with its tests written first):

| Change | Holds |
|---|---|
| `exercises`: `video_url`, `feel_where`, `feel_cues text[]`, `feel_mistake`, `feel_reviewed` | The chosen video and the feel-it text for built-in exercises (4.5). They ship inside the app (`src/data`); the reference schema gets them when the optional server comes (Later) |
| `exercise_notes` (new) | Your own per exercise, built-in or custom: pinned video, your copy of the feel-it text, a free note. One row per user and exercise, your rows only. *Done 18 December 2026 in the reference schema (`20261218120000_exercise_notes.sql`, with `weight_unit`); on the device since migration 1* |
| `user_settings`: `color_theme` (`dark` or `colourblind`) | The colour-blind safe switch, so it follows you to a new phone |

**Planned for M3** (a new migration, with its tests written first):

| Change | Holds |
|---|---|
| `routines` (new) | Saved workouts (4.7): name, notes, your order, archived. Your rows only |
| `routine_exercises` (new) | Each saved workout's exercises: order, superset group, rest time, target sets, rep range, set kind |
| `routine_exercise_substitutes` (new) | Substitutes for an exercise in a saved workout, in order (4.11) |
| `workout_exercises`: `substituted_for` | The exercise this one replaced, if any (4.11) |
| `workouts`: `routine_id` | Which saved workout a workout was started from, for "last done" |
| `sets`: `kind` (`normal`, `drop`, `rest_pause`), `parent_set_id`, `to_failure`, `partial_reps` | Drops and mini-sets are their own rows pointing at their top set; `partial_reps` is the counter's extra reps (4.8) |
| `user_settings`: `weight_unit` (`kg` or `lb`), `distance_unit` (`km` or `mi`); `weight_step_kg` joined by `weight_step_lb` (5 to start) | The swap and each unit's own weight step (4.16) |
| `exercise_notes`: `weight_unit` | One exercise shown in the other unit (4.16). *Done 18 December 2026: device migration 3 and the reference schema* |
| `user_settings`: `drop_percent` (20–30, 25 to start), `rest_pause_s` (10–20, 15 to start), `warmup_rest_s` (60 to start) | The settings in 4.8 and the warm-up rest in 4.1 |
| `sets`: `rest_after_s` | The planned rest after this set when it differs from the exercise's (4.1). The rest actually taken still comes from the times sets were logged |
| `routine_exercises`: `rest_after_s smallint[]` | A saved workout's rest pattern, one value per gap |
| `exercise_session_stats` | Changed to leave drops and mini-sets out of working sets, averages and e1RM, keep them in volume, and add a past-failure total |

**Planned for M5** (editing past workouts, 4.4; a new migration with its tests written first):

| Change | Holds |
|---|---|
| `workouts`, `workout_exercises`, `sets`: `updated_at` | When the row last changed, so a restore keeps the newer copy |
| `workouts`: `edited_at` | The last edit after finishing, for "Edited 18 Dec" |
| `workouts`: `deleted_at` | A deleted workout is kept as a marker without its sets, so restoring an older backup does not bring it back |

**Planned for M6** (programs and import, a new migration with its tests written first):

| Change | Holds |
|---|---|
| `programs` (new) | Name, notes, source file name, start date, archived. Your rows only |
| `program_days` (new) | Block label, week, order, label, deload flag, and the saved workout for that day (empty for a rest day). Program days' workouts are hidden from the Saved workouts list |
| `routine_exercises`: `warmup_sets int4range`, `rir smallint[]` (one per set), `rest_min_s`, `rest_max_s`, `technique`, `note`, `optional`, `choice_of text[]` | The program targets in 4.12 |
| `exercise_aliases` (new) | A name from a file and the exercise you matched it to, so the next import asks less. Your rows only |
| `import_mappings` (new) | A file's header row and how you mapped its columns |

**Later: the optional server and collaboration** (not in v1; a new migration with its tests written first. The access rules would be the riskiest part, so every rule gets pgTAP tests for owner, editor, viewer, outsider and signed out. People would be anonymous accounts per device, never email and password):

| Change | Holds |
|---|---|
| `profiles` (new) | A display name per person on the server, visible to people they share with |
| `routine_members`, `program_members` (new) | Who has access to a saved workout or program, as `viewer` or `editor`; the creator is `owner` |
| `invites` (new) | Invite codes: what they open, role, expiry, uses left, revoked |
| `program_log_shares` (new) | People who chose to show their logs for a program to its editors |
| `activity` (new) | Changes to shared items: who, what, before and after, when; kept 90 days |
| Access rules | Changed from "your rows only" to "your rows, plus items you are a member of"; through small `security definer` functions (`can_view`, `can_edit`) so every table asks the same question |
| `push_subscriptions` (new), scheduled push | For the web app's rest alert with the phone locked (4.15) |

`tracking_type` on each exercise decides which inputs appear:

| Type | Exercises | Example |
|---|---|---|
| `weight_reps` | 558 | Bench press |
| `reps` | 190 | Pull-up (weight can still be added) |
| `duration` | 109 | Plank |
| `distance_duration` | 18 | Treadmill running |
| `weight_duration` | 12 | Farmer's walk |

These types were worked out by rule from the source data, not checked one by one. Expect to correct a few.

**On the device** an exercise with history cannot be deleted, only archived. The Postgres reference schema keeps row level security (you see only your own rows; signed-out visitors nothing) for the later server.

**Without signal:** everything works, because nothing needs a server. Only video links, Google Sheets links (4.13) and opening a shared link in a browser need signal.

**Saving and backups**

- The active workout is saved to the device database after every change, so closing the app or a crash loses nothing.
- **Backup** writes everything (workouts, saved workouts, programs, custom exercises, notes, settings and the device ID) to one compressed file, shared to Files, iCloud Drive, Google Drive or email. The app reminds you monthly.
- **Restore** reads a backup and merges it by id: restoring twice adds nothing, and a backup from another device is added alongside. From M5, when both hold the same workout, the copy changed last wins, and a deleted workout stays deleted.
- The phone creates all ids, so merging can never duplicate a record.
- The device database has its own numbered migrations (SQLite's `user_version`), run once each on start.

## 7. Technical choices

| Concern | Choice |
|---|---|
| Project | `npx create-expo-app@latest --template default@sdk-58` |
| Navigation | Expo Router (included in the template) |
| Device database | `expo-sqlite` with numbered migrations in `src/db`, mirroring `supabase/migrations`; the catalogue shipped as a bundled file. Tests run the same migrations on Node's built-in `node:sqlite` |
| Backup files | One compressed JSON file (`fflate`), shared through the system share sheet |
| Supabase client | Later only, for the optional server |
| On-phone storage | `expo-sqlite` |
| State | React state and context; add a library only when it hurts |
| Styling | React Native `StyleSheet`, dark theme first |
| Timer alerts | `expo-notifications` (local only), `expo-haptics`; `expo-keep-awake` keeps the screen on during a workout (the Screen Wake Lock API in the web app) |
| History calendar | Own component, no library |
| Video links | `expo-web-browser`, or the YouTube app through `Linking` |
| Units | `expo-localization` for the starting unit (works in Expo Go and on the web) |
| File import | `expo-document-picker`; `expo-file-system` file handles for reading in chunks; `fflate` (streaming unzip) and `saxes` (streaming XML) for `.xlsx`; our own CSV tokenizer. All plain JavaScript, so they work in Expo Go |
| Design system | Own tokens and components in `src/design` (section 9) |
| Tests and evals | Jest with the `jest-expo` preset, React Native Testing Library, pgTAP for the database (section 8) |

| Web app | Expo's web build (`npx expo export -p web`), a service worker for offline use, hosted on Cloudflare Pages with the COOP/COEP headers `expo-sqlite` needs (4.15) |
| Android APK | Built and signed in GitHub Actions on each version tag; the signing key lives only in the repository's secrets |

Rule: only add libraries that work in Expo Go **and** on the web, or have a web fallback behind the same interface. Anything with its own native code needs a paid Apple account or a Mac.

Expo's documents for SDK 57 and 59 say local notifications work in Expo Go; the SDK 58 page does not say either way. Check the rest timer notification on the phone in M3. If it fails, the timer still vibrates while the app is open.

## 8. Tests and evals

Written **before** the code they check. Each milestone starts by adding its tests and eval cases, which fail at first; it is done when they pass.

**Tests** are pass or fail: the code does what the spec says. **Evals** score the parts where "right" is a matter of quality (which exercises count as similar, how close a suggested weight is, whether a cue is any good), on hand-labelled cases, against a bar set in advance.

### Commands

| Command | Runs | When |
|---|---|---|
| `npm run lint` | ESLint with TypeScript best-practice rules, no warnings allowed | After every change, before the tests (CLAUDE.md, implementation journey) |
| `npm test` | Unit and component tests | Constantly; before every commit |
| `npm run eval` | Evals that need no network, with a score table | Before every commit that touches the logic or the content |
| `npm run eval:links` | The video link check (needs network) | Monthly, and after adding links |
| `npm run e2e:web` | A real workout in the web build, driven in Chrome (needs Chrome; after `npm run build:web`) | After changing screens or storage |
| `npm run publish:phone -- "message"` | Type check, lint, tests and evals (only parts not built yet may fail), web build and browser test, then `eas update` to the `main` branch for Expo Go | To put the current code on the phone |
| `supabase test db` | Database tests on the local stack | After every migration |
| `npm run check` | Type check, lint, tests, evals, database tests (all but the link check) | Before every commit and every `eas update` |

### Tests

| Area | Cases, at least |
|---|---|
| Weight estimate (4.3) | The worked example gives 120 kg × 8; rounds down to the weight step; your own ratio replaces the starting guess; no similar exercise gives nothing; body weight exercises give nothing; dumbbells overhead and curls 0.5, cable rows 0.9; isolation 0.45 from a compound lift; leg press 1.5 and hack squat 0.9; your own ratio replaces only the kind factor and is worked out with load factors left out; each factor is named in the text |
| Similar exercises and alternatives (4.3, 4.6) | Push never matches pull; no shared main muscle never matches; the same-resistance list holds only that kind; archived and the exercise itself are left out; custom exercises are in |
| Supersets (4.2) | Round order A1 → A2 → rest; unequal set counts; unlinking; moving keeps members together; repeating a workout keeps groups |
| Saved workouts (4.7) | Starting copies exercises, order, supersets, rest, targets and set kinds; changes during a workout do not touch the saved one until you choose Update; delete (hidden, History kept); dragging an exercise in the editor lands it where it was dropped; "last done"; *Save as workout* keeps exercises, order, supersets, rest, top sets (warm-ups left out), rep range and set kind |
| Drop and rest-pause sets (4.8) | Drop weights at 20, 25 and 30 % rounded down to the step (14 → 10 → 7.5 at 25 % and 2.5 kg); no rest timer between drops or mini-sets, one after the last; the pause countdown, which runs only between a logged set and its own unlogged mini-set; past failure = drop reps + mini-set reps + partials; averages and e1RM use top sets only, volume counts all |
| Moving and minimising (4.9) | Moving a superset moves all of it; joining and leaving a superset by moving; Move up / Move down at the ends; Undo restores the order; a workout with no activity for 4 hours finishes at its last activity, or is discarded when nothing was logged; minimising keeps timers running; the bar shows the rest over the break and hides the break pill; a second workout cannot start |
| Rest timer (4.1) | Which rest length applies to each gap (that gap, the same gap last time or in the saved workout, warm-up rest, the exercise's rest, default); Set all gaps; the rest taken per gap; the end time survives the app being paused; ±15 s and Skip; the notification is cancelled on Skip; compact by default, and the compact or full choice is remembered |
| Calendar (4.4) | Month grid for a month starting on any weekday, with Monday or Sunday first; a workout started at 23:50 lands on its own day; the summer time change; months with no workouts |
| Editing past workouts (4.4) | Cancel leaves the workout exactly as it was; Save keeps every change; a new date or start time moves every set's time by the same amount, so rest taken is unchanged; a future date and a duration over 24 hours are refused; last time and averages use the edited numbers; a saved workout and a program are untouched; restoring an older backup keeps the newer edit and does not bring back a deleted workout |
| Video links (4.5) | Search link encoding (names with "/", "&", "'"); a pinned video beats a chosen one, which beats search |
| Device database and backup | Migrations run in order, once; the device ID is made once and kept; a backup restores exactly; restoring twice adds nothing; a backup from another device merges by id; an interrupted restore changes nothing; last time ignores unfinished workouts; one exercise's own unit is kept, and it and your note never overwrite each other |
| Design system (9) | Every text and background pair meets its contrast ratio in both themes; done and danger differ in hue family in the colour-blind theme; no colour codes outside the tokens file; every component renders and has an accessibility label; with Reduce Motion every duration is 0 |
| Exercise categories (4.10) | In place as pgTAP: every built-in exercise has a body part and a pattern; spot checks of patterns and fixes; Smith machines are their own kind; custom exercises get body part and resistance; an unknown pattern is refused |
| Substitution (4.11) | The order of offers; *this workout only* leaves the saved workout alone; *from now on* changes only the remaining weeks and makes the old exercise the first substitute; logged sets stay with the old exercise; averages never mix two exercises; a choice slot remembers the answer |
| Programs (4.12) | Finishing moves to the next day; skip, repeat, jump; rest days; RPE becomes RIR; each technique becomes the right set kind |
| Metric and imperial swap (4.16) | 185 lb shows back as 185 lb after storing; 2.5 lb steps round-trip; swapping and swapping back shows identical numbers; history shows exact conversions, pre-filled weights round to the step; each unit keeps its own step; a per-exercise unit beats the app's; weight and distance set separately; starting unit from the phone, from the web region (en-US imperial, en-GB metric), else metric; switching changes no stored value |
| Import readability (4.13) | The template reads 100 %; a sheet of random text and a sheet that is only notes are refused under 10 % with reasons and the template; no exercise rows or no sets/reps column is refused at any score; 10–60 % opens the raw grid; lb → kg for metric and lb kept for imperial, kg → lb for imperial, unit-less weights follow the file |
| Import parsing (4.13) | CSV: quotes, line breaks inside quotes, a field split across chunks at every byte position, BOM and UTF-16, semicolons and tabs, decimal commas. XLSX: shared and inline strings, merged cells, dates read back as ranges from their format, numbers like 2.0. Layout: stacked headers, repeated week headers, carried-down day names, rest days, block and week rows. Values: every form in the 4.13 table. Name matching: abbreviations, brackets, never a different pattern without asking |
| Import streaming (4.13) | A generated 50 MB CSV and a generated 50 MB XLSX parse with peak memory under 50 MB; progress only goes up; Cancel stops within one chunk and saves nothing; files over the limits are refused early |
| Share a copy (4.14) | A link round-trips a program exactly; nothing after `#` reaches a server; too large falls back to a file; custom exercises arrive as custom exercises; logged numbers never travel with a plan |
| Collaboration (4.14, Later) | pgTAP for every access rule and role (owner, editor, viewer, outsider, signed out); expired, used-up and revoked invites refused; viewers cannot edit; logs visible to editors only when shared; later edit wins and the other lands in Activity; restore; leaving keeps a copy |
| Web app and APK (4.15) | The web build loads with the network off after one visit; the storage interface passes the same tests on `expo-sqlite` and the web store; the rest alert falls back to sound with the screen kept awake; the APK's update check compares versions correctly |
| Reference database | pgTAP in `supabase/tests`, one file per migration (two are in place); keeps the Postgres schema the device mirrors correct for the later server |

### Evals

Cases live in `evals/` as JSON lines, one file per eval, readable and editable by hand. The bars below are starting values; change them only on purpose, in the same commit as the reason.

| Eval | Cases | Scored by | Bar |
|---|---|---|---|
| **Alternatives** | 40 exercises across all main muscles and kinds of resistance, each with alternatives labelled *good* or *wrong* by you. I prepare a draft list; you correct it | Share of *good* in the top 5; any *wrong* in the top 5 | ≥ 80 %, and no *wrong* |
| **Suggested weight** | Pairs of "what you can do on A" and "what you then did on B". Your own numbers since 20 December 2026 (13 cases); more from your logs are added during M7 | Error against what you really did | Middle error ≤ 10 %, none over 25 %, and never more than 15 % *over* (too heavy is worse than too light) |
| **Feel it** | Every drafted text | Rules: a main muscle named in "feel it in"; 2 to 4 cues; each under 120 characters; a "watch out" line; none of a list of banned phrases ("push through the pain", "no pain no gain", medical claims) | 100 % for loaded text |
| **Feel it, quality** | The 60 most common exercises | You mark each as keep, fix or redo | ≥ 90 % keep before the draft tag comes off |
| **Categories** | 143 built-in exercises, up to 5 from each of the 30 patterns, labelled by you (`evals/categories.jsonl`, drafted from the catalogue) | Share whose body part and pattern you agree with | ≥ 95 % |
| **Import** | Sheets generated by a script to copy hard layouts, the example's among them (stacked headers, merged days, ranges turned into dates, techniques, substitutions, rest days), each with the program it should give | Share of fields read right; names matched right or asked about | ≥ 98 % of fields, and no wrong match shown as exact or likely. Every hard layout scores ≥ 60 % readability; every junk file < 10 % |
| **Video links** | Every stored link | YouTube address; the video still exists (YouTube's public oEmbed address answers for it) | 100 % |

The 17 December audit (4.10) already fixed the clear cases: Smith machines lumped in with other machines, flyes marked compound, good mornings marked push. Fix further rows in a data migration when an eval trips on them, not by bending the scoring.

**Import test files are made, not copied.** A script builds `.xlsx` and `.csv` files that copy the hard layouts with made-up exercises and numbers. Real programs, paid ones above all, are copyrighted and stay out of the public repository: keep your own in `imports/private/` (git-ignored) to try by hand on the PC.

## 9. Design system

Built **before** any real screen, so every screen is made from the same parts.

**Made for the gym:** dark, readable at arm's length, large targets for a sweaty thumb, one hand, little time to look.

### How it is made

1. **Look on a page first.** Done: the [FitnessTracker design system in Claude](https://claude.ai/artifact/YNZKMCLeC6XwYX66sEPq4x) holds the tokens (two themes), a README of usage rules, the logo, and web previews of the 23 components below, styled from the tokens. Change colours, sizes and spacing there, or ask Claude to; it is the source until the app exists. Private to you until you share it.
2. **Tokens** in `src/design/tokens.ts`, generated from that design system's `tokens.json` at the start of M1 (a small script, so later edits there can be pulled again): every colour, size and spacing value in one place.
3. **Components** in `src/design/components`, each with a test.
4. **Showcase screen** at `/design` in the app, showing every component with real-looking data, to check on the phone in Expo Go. Hidden from the tabs.

### Tokens

| Group | Contents |
|---|---|
| Colour | Background, surface, raised surface, divider; text main, secondary, disabled; accent (one colour, for the main action); done (logged set); rest (timer); warning (rest nearly over); danger (delete); three superset colours for A, B, C; calendar dot. Two themes, both dark: *Dark* and *Colour-blind safe*, which swaps the state and superset colours for Okabe & Ito hues (done blue, rest reddish purple, warning yellow, accent amber, danger vermilion) |
| Elevation | Three shadows cast down and to the right: buttons and cards; things floating over the screen; sheets |
| Type | System font. Numbers use tabular figures so they do not jump. Sizes: timer 64, set numbers 28, numbers in set rows 20, title 22, body and body-strong 17, small 13. Follows the phone's text size, with a cap so layouts hold |
| Space | 4-point steps: 4, 8, 12, 16, 24, 32 |
| Shape | Corner radius 8 and 16, and round (999) for dots and rings |
| Touch | Every target at least 56 points (Apple's minimum is 44; gloves and sweat argue for more); list rows 64, set rows 56. One exception at 44: the compact rest bar's buttons and the rest chips between set rows |
| Motion | Durations 120, 200 and 280 ms, three easing curves and a press scale (0.97); every duration is 0 when the phone's Reduce Motion is on. Only state changes move (press, loading, set logged, collapse, sheets, break timer shrinking, toasts); nothing loops but a spinner. In the app: React Native `Animated` and `LayoutAnimation`, both in Expo Go |

**Contrast:** body text at least 4.5 : 1 against its background, large text and icons at least 3 : 1, in both themes. Checked by a test, not by eye.

**Logo:** a bar seen from the side with three plates rising left to right, for progressive overload. No words in the mark, so it survives a rename. The design system's Logos assets hold the mark, a one-ink version, a wordmark and the 1024 px app icon Expo needs.

### Components

| Component | Used for |
|---|---|
| Button | Primary, secondary, quiet, danger; with a loading state |
| Number field | Weight and reps: tap to type, or − and + by the weight step; large digits |
| Units switch *(to design)* | The Settings switch (metric or imperial, set separately) and the column-header menu in a workout (4.16) |
| Set row | One set in four columns (Set, Previous, kg, Reps) and a tick that logs it in one tap; rest chips between rows, each gap its own length |
| Exercise card | Header with ≡ handle, name, ⓘ and Swap; then the set rows with rest chips between them. A suggestion line only for an exercise never done before; no last-time or average lines |
| Superset bracket | Joins cards, with the A1 / A2 labels and the group colour |
| Rest timer bar | The countdown with −15 s, +15 s, Skip, along the bottom |
| Break timer sheet | Presets, custom time, count up |
| Month calendar and day cell | History; dots, today ring, selected day |
| Tag | *rough* / *good* on suggestions, *draft* on feel-it text |
| Feel-it block, video button | Exercise guidance (4.5) |
| List row, search field, filter chip | Exercise list and alternatives |
| Sheet, toast with Undo, empty state | Everywhere |
| Loading | Spinner, loading button, skeleton rows, status line; nothing for waits under 300 ms |
| Break timer, minimised | The floating pill and the card from 4.1 |
| Workout | The active workout's header (time, sets, volume as one small text line; Finish) and a past workout's summary card (History, after finishing, Edit, Repeat) |
| Workout, editing *(to design)* | A past workout in the active workout's cards: header "Editing · date" with Cancel and Save, date, time and duration fields, no tick and no timers (4.4) |
| Motion | Not a part but the rules and a live demo of every transition, moving and minimising included |
| Active workout | The whole screen: header with ▾ minimise, exercise cards with ≡ handles, a card being moved, the compact rest timer bar |
| Active workout, minimised | One plain bar docked above the tab bar: name, elapsed time, the one running timer |
| Saved workouts | The list on the Workout tab, with Start, tags and drag to reorder |
| Drop set, rest-pause set | The top set with F, its drops (↓1 ↓2) or mini-sets (+1 +2) joined by a rail, and the pause countdown |
| Past-failure counter | The +1 rep counter and the totals chip |
| Substitute sheet | 4.11: reach first (*This workout* or *From now on*, with what will change), then the plan's substitutes, your past swaps, same movement by kind of resistance; one tap swaps, with Undo |
| Share and members *(to design)* | Share sheet (link, file), members with roles, invite code, Activity list, "changed by" marks |
| Program *(to design)* | Next-day card on the Workout tab; weeks × days progress grid with ticks and swaps |
| Import *(to design)* | Progress with Cancel, column mapping, name matching (exact, likely, pick one), preview |

**Rule:** screens use only tokens and these components. A new need means a new component here first, shown on the showcase screen.

## 10. Milestones

Each one ends with something you can check on the phone or on the PC.

- [x] **M0: tests and evals first.** *(Done 17 December 2026; see section 12.)* Create the app (section 7) and set up Jest, the eval runner and the commands in section 8. Write the tests in section 8 against empty functions, and the first eval cases: the alternatives draft for you to correct, made-up weight cases, the feel-it rules.
  *Done when `npm run check` runs, the tests fail for the right reasons, and the eval table prints.*
- [ ] **M1: prove the route, then the design system.** Publish the almost empty app with `eas update`, shut down the PC, and open it on mobile data. **Then switch on flight mode, close the app fully and reopen it.** If either fails, choose a fallback from section 3 before building more. **Also prove the public iPhone route:** export the web build, host it, add it to the Home Screen, then flight mode and reopen; check `expo-sqlite` on the web there. Then section 9: approve the look, build tokens and components, the showcase screen.
  *Done when the showcase works offline on the phone and the design tests pass.*
- [ ] **M2: exercises.** The device database with the catalogue shipped in the app, and the device ID. Categories (4.10: done in the reference schema; the eval still to label). Body-part groups, search, filters, details, video links, feel-it text (drafted, checked, loaded), alternatives, custom exercises, offline cache.
  *Done when the alternatives, categories, feel-it and link evals pass.*
- [ ] **M3: log a workout.** Active workout saved on the device, "last time" values, backup and restore, rest timer, break timer, supersets, Swap and substitutes (4.11), settings, the metric and imperial swap (4.16), saved workouts, drop sets, rest-pause sets, the past-failure counter, moving and minimising.
  *Done when a full workout started from a saved workout, with a drop set and a rest-pause set, logged in flight mode, survives force-closing the app and restarting the phone, restores exactly from a backup file, and the rest timer alerts you with the phone locked (in Expo Go).*
- [ ] **M4: averages and suggestions.** *(Built 19 December 2026; see section 12.)* Session summaries on the phone, averages on each exercise, suggested starting weight with its source.
  *Done when the suggested-weight eval passes and an exercise you have never done shows a suggestion you judge sensible at the gym.*
- [ ] **M5: history calendar.** Month calendar, day list, detail with rest taken, edit (4.4), delete, repeat, save as workout.
  *Done when you edit last week's workout on the phone (a weight, a set removed, the date moved), Cancel changes nothing, Save shows it on the new day with the same rest taken, and a restore from an older backup keeps the edit.*
- [ ] **M6: programs and import.** Programs (4.12), then the importer (4.13): the streaming CSV and XLSX readers with their tests first, then layout reading, column and name matching, the preview, Google Sheets links.
  *Done when the import eval passes, the streaming tests pass on 50 MB files, and your own 12-week sheet imports on the phone with only the names it asks about to fix.*
- [ ] **M7: use it for two weeks.** Fix what annoys you, add real cases to the suggested-weight eval, review feel-it text.
- [ ] **M8: share a copy.** Share a saved workout, program or finished workout by link and file; open a link in the web app; add it (4.14). Collaboration stays in Later.
  *Done when a program shared from your phone opens on another phone with no account and no server, exactly as sent.*
- [ ] **M9: public release.** Licence (done: MIT), privacy note, the web app on Cloudflare Pages, the signed APK from GitHub Actions, Android developer verification (4.15).
  *Done when someone else installs it from the README alone, on an iPhone and an Android phone, without your help.*
- Then pick from "Later".

## 11. Risks

| Risk | Plan |
|---|---|
| Published app will not open offline in Expo Go | Tested at the start of M1, before any feature is built |
| Expo Go moves to a new SDK and the app stops opening | Upgrade with `npx expo install expo@latest --fix`; logged data stays in the device database (keep a backup before upgrading) |
| The phone is lost, reset, or the app deleted, and the data with it | Backup file with a monthly reminder; save it to iCloud Drive or Google Drive; on the APK, Android's Auto Backup too |
| Expo Go becomes too limiting | Paid Apple account; same code, own app |
| Rest timer notification does not arrive in Expo Go | Tested in M3. Vibration while the app is open still works |
| A suggested weight is far off | It is labelled and never filled in by itself. Your own ratios replace the starting guesses as you log. The suggested-weight eval guards against overestimates |
| Drafted feel-it text is wrong or unsafe | Checked by rules before loading, tagged *draft* until you review it, and always editable |
| A chosen video disappears from YouTube | The link eval finds it; the search link is always there |
| An import misreads a sheet | The preview shows how every column and name was read; nothing is saved until you confirm; the import eval covers hard layouts |
| A big file freezes or crashes the app | Read in chunks with size limits, a memory test, and Cancel |
| A paid program ends up in the public repository | Test files are generated; your own files live in a git-ignored folder |
| A bug in the access rules shows someone's data to another person | Not a risk in v1: nothing leaves the device. If the server comes later, every rule is tested for every role first |
| Android's verification rules tighten further | The web app works on Android too; register the signing key before the worldwide start in 2027 |
| The web app on iPhone is weaker than an app (no code while locked, no vibration, storage) | Screen kept awake, sound for the rest alert, backup reminders; tested in M1 before the rest is built |
| `expo-sqlite` on the web is still alpha | Same storage interface with an IndexedDB fallback, chosen in M1 |
| Running an open-source project takes time (issues, releases) | Releases are automated; no public server to run; contributions welcome but optional |
| Restoring an older backup undoes an edit or brings back a deleted workout | From M5 each row keeps when it last changed and deletions leave a marker; the newer copy wins; tested |
| A spreadsheet's "6-8" was already turned into a date before upload | Read back from the cell's format; if the format is lost too, the preview flags dates in number columns for you to fix |

## 12. What has been tested

**M4, 19 December 2026: averages and suggestions, built on the PC.**

- **Logic:** session summaries from finished workouts (`src/logic/history.ts`), averages of the last 5 sessions and the best e1RM, the suggested weight with all five steps of 4.3, your own ratios (the middle value per pair of kinds), and the text of each (`src/workout/guide.ts`) in kg or lb, rounded down to that unit's step. Tests: the worked example, rounding, your own ratio either way round, the same kind, ties by date, lb, body weight, sets logged without reps.
- **Screens:** the exercise page, *Add exercise* and the set sheet (4.3 *Where it shows*). The browser test checks all three after logging bench press 100 × 8: the bench page shows best e1RM 126.7 kg, machine bench press offers ≈120 kg × 8 *rough*, and *Use* fills the set.
- **Suggested-weight eval: passes** with your own numbers (13 cases, 20 December 2026): middle 2 %, max 11 %, over 11 %, against ≤ 10 %, ≤ 25 %, ≤ 15 %. With one factor per kind it failed (middle 15 %, max 128 %: the pec deck from bench press). The fix adds factors by movement, an isolation factor and load factors for leg press, hack squat, incline dumbbell press and overhead extension. They were set from these cases, so your logs in M7 are the real test.

**M3, 17–18 December 2026: logging a workout, built on the PC.**

- **Logic** (tests from M0, all passing): units and the swap, drop weights, rest-pause pause, past failure, exercise stats, rest per gap, timers with fixed end times, supersets (labels, rounds, link, unlink), moving cards and supersets, saved workouts (start, changes, update, delete, drag in the editor), a workout left alone for 4 hours ending, substitution (offers, this workout, from now on, choice slots), backup files (gzip) and merging.
- **Device database, migration 2:** workouts, their exercises and sets, saved workouts. Saved after every change; last time comes only from finished workouts; past swaps feed the substitute sheet; settings; backup export and restore that adds only new rows, all or nothing (27 database tests).
- **Screens:** Workout tab (saved workouts with Start and Edit, start empty, the running workout, Settings; no break timer there, 18 December 2026); the active workout (set columns, Previous, tap a set to plan it, the tick logs it, hold the number for W / F / normal, rest chips per gap, + Set / − Set / + Drop / + Mini-set, +1 rep under F sets, the past-failure chip, the exercise menu with Swap, superset with next / unlink, move up / down, rest 2:00 after every set, remove; Finish in the header and again at the end of the list, where Expo Go's own tools button cannot cover it, asks to update the saved workout); the substitute sheet (this workout or from now on); the compact rest bar (−15, +15, Skip); the minimised bar above the tabs with the one running timer; the saved-workout editor; Settings (backup and restore, units with weight and distance separately, steps, rest, superset pause, auto-start, drop step, rest-pause pause, colour-blind theme); History as a plain list until M5, where tapping a workout offers *Save as workout*. Added 18 December 2026: the kg / lb column header opens the unit menu (everything, or only this exercise, which then shows an *lb* tag); the rest-pause pause counts down between a set and its mini-set and vibrates at the end; the screen stays on while a workout runs. Added later the same day: the superset rail in the group's colour with a ring on the exercise that is next; the full rest view (tap the compact bar; remembered) with what is next; the break pill floating bottom right, above the rest bar, and above the tab bar when no workout runs (yellow *Break over*, tap to dismiss); *Save as workout* at the end of the running workout. Gestures (`react-native-gesture-handler`, its v3 hooks, with React Native `Animated`): hold a card's ≡ handle and drag it, an accent line showing where it will land, a superset moving as one, with an Undo toast; swipe a set row left to delete it (also an accessibility action), with an Undo toast; pull the workout header down to minimise it; drag the break pill to any corner, where it stays. The decisions (where a card lands, how far a swipe or pull must go, the nearest corner) are plain functions with their own tests.
- **Rest alert:** a local notification at the end time on the phone (`expo-notifications`; local notifications work in Expo Go), a haptic when it ends with the app open.
- **Lint and types:** ESLint with TypeScript best-practice rules, no warnings; stricter compiler options (CLAUDE.md).
- **In a browser** (`npm run e2e:web`, Chrome driving the real web build): start an empty workout, add bench press, plan 100 kg × 8, log it, the rest timer starts at 1:30, open the full rest view and shrink it, swipe a set away and Undo it, hold and drag the row above the bench press and Undo it, drag the break pill to the top left and tap it, pull the header down to minimise and open the workout again, show only this exercise in lb (220.5 lb) and back, add a mini-set and see the 0:15 pause, superset it with a row and see the rail and the ring on A2, start a 1:00 break and see the pill, finish, reload the page, the workout is in History, *Save as workout* from it, drag its row above the bench press in the editor (no Move up or Move down there), find it on the Workout tab after a reload, see the order kept, and *Delete* it (20 December 2026) (passed three times in a row on 18 December 2026). It found two real bugs, both fixed: the web database must wait for its SQLite worker before opening, and a reloaded page must wait for the old one to let go of the database file (two open tabs now get a plain message).

**Still to do in M3:**

1. *On your phone, in Expo Go:* a full workout from a saved workout with a drop set and a rest-pause set, in flight mode; force-close the app and restart the phone; restore it from a backup file; the rest alert with the phone locked.
2. *Not built yet:* collapsing a superset's cards to one line each (the cards stay full size beside the rail); while a card is dragged the others do not slide aside (an accent line shows where it will land) and the list does not scroll by itself near the edges, so a long drag is done in two moves.
   *Found and fixed in the browser test, 18 December 2026:* on the web, a button inside a draggable pill kept a press half-done, so the next drag anywhere was lost. The pill's tap is now a gesture too.
3. *Reference schema behind the device:* `supabase/migrations` does not yet mirror device migration 2 (saved workouts, set kinds, drop and rest-pause rows, per-gap rest, the M3 settings). Add it as one tested migration before the optional server is started.


**M2 so far, 17 December 2026.**

- **Device database** (`src/db`): `expo-sqlite` on the phone and the web app, the same migrations tested on Node's built-in SQLite. Migration 1 holds settings, custom exercises and your notes per exercise. Migrations run once each, in order, and a failing one leaves nothing behind. The device ID is made once and kept in the database. On the web the database opens in the browser after the page loads; checked in Chrome on the PC against the real web build.
- **Exercises tab:** body-part chips, search, and filters for movement, equipment and muscle in a sheet; **+ New** for a custom exercise.
- **Exercise page:** the video button (your pinned video, else a YouTube search; chosen videos come later), your notes (pinned YouTube link, free note; only YouTube links are accepted), the instructions, and alternatives: same movement and kind first, then the best of each other kind.
- **Custom exercises:** add, edit, archive and unarchive; their body part and kind of resistance are worked out on the device the same way the reference schema does it (a test compares all 887).
- **Tests:** similarity, alternatives, video links, feel-it rules, categories and the device database pass. Still failing on purpose: the weight estimate (M4) and backup and restore (M3).
- **Evals:** alternatives score 91 % with no wrong picks, against my draft; categories has 143 drafted cases. Both show *needs review* until you check them.

**Done since, 17 December 2026:**

- Both drafts reviewed: alternatives 91 % with no wrong picks, categories 143 of 143 agree. Both evals pass.
- **Feel-it texts** for all 887 exercises (4.5): 60 written one by one, 827 from their movement pattern; all pass the rules and show on the exercise page with the *draft* tag.
- **Chosen videos** for 54 of the 60 most common exercises (4.5), each checked to exist (`npm run eval:links`); the exercise page shows the video's title and channel. Five matches were dropped (a wrong variation, a machine instead of a bar, a comparison video, two swear words in titles) and one exercise had no good match; these six use the YouTube search link until you pin or choose better ones.

**Still to do in M2:** read the 60 written feel-it texts and watch the 60 videos (the *Feel it, quality* eval stays at *needs review* until you mark them).

**M1 so far, 17 December 2026.** Done on the PC; the two route checks need your phone (below).

- **No template left:** every Expo and React image and screen is gone. The app icon (iPhone), the Android adaptive icon (foreground on `accent`, plus a monochrome layer), the splash and the favicon are rendered from the design system's logo files, kept as `assets/logo/*.svg`. The tab icons are drawn from the same shapes.
- **Tokens:** `src/design/tokens.ts` is generated from the design system's `tokens.json` by `npm run tokens`.
- **Components** in `src/design/components`: text styles, Button (four kinds, loading, disabled, compact), Card, Tag, Spinner, Skeleton, EmptyState, Toast, NumberField, set columns, SetRow, RestGap, RestTimerBar (compact), SearchField, Chip, List and ListRow, the logo mark and wordmark, tab icons. Theme switch (Dark, Colour-blind safe) and Reduce Motion are handled by `ThemeProvider`.
- **Showcase** at `/design` (the **Design system** button on the Workout tab) shows each one with real-looking data and a theme switch.
- **Screens:** three tabs (Workout, History, Exercises). Exercises already lists, searches and filters the 887 exercises by body part.
- **Web app:** `npm run build:web` exports it with a service worker that caches all 42 files, a manifest, the Home Screen icon and Cloudflare headers. Checked in a browser on the PC: every screen renders as designed.
- **Tests:** the 47 design-system tests pass (contrast in both themes, colour-blind hue split, Reduce Motion, no colour codes outside the tokens, every component renders with an accessibility label, in both themes). 124 others fail only as "not implemented", for later milestones.

**Still to do in M1, with your phone:**

1. *Expo Go route:* `npx eas-cli@latest login`, `eas init`, `eas update:configure`, then `eas update --branch main`. Shut down the PC, open the project in Expo Go on mobile data, then flight mode, close Expo Go fully and reopen.
2. *Web app route:* put `dist/` on Cloudflare Pages (free; it reads `public/_headers`), open the address in Safari, Share → Add to Home Screen, open it once, then flight mode, close it and reopen. Check `expo-sqlite` there when the device database exists (M2).
3. *Look:* open **Design system** on the phone and approve it, or say what to change.

**Components still to build** as their screens need them: superset bracket and sheet (M3), break timer sheet and mini (M3), active workout and minimised bar (M3), saved workouts list (M3), drop and rest-pause sets and the past-failure counter (M3), substitute sheet (M3), units switch (M3), feel-it block and video button (M2), month calendar (M5), workout summary (M5), editing a past workout (M5).


**M0, 17 December 2026.** The app was created from the SDK 58 template; Jest (`jest-expo`), the eval runner (`tsx`) and the commands in section 8 are set up. `npm run check` runs every step and prints a summary:

- **Type check:** passes.
- **Tests:** 152 in 19 files. 133 fail as they should, each with "Not implemented: <function> (SPEC x)", against 66 empty functions in `src/logic`, `src/import`, `src/db` and `src/design`. One fails on purpose: the Expo template's own colour codes, which M1 replaces. 4 pass (the shipped catalogue: 887 exercises, every one with a pattern and body part). 15 are listed as to-do for later milestones (streaming 50 MB imports, the web build, components).
- **Evals:** the table prints. Alternatives (40 cases, my draft, `reviewed: false` until you correct it) and suggested weight (12 made-up cases) say "not implemented"; feel-it has its rules (`evals/feel-it.rules.json`) and no texts yet.
- **Database tests:** 34 pass.

The catalogue now ships as `src/data/exercises.json`, exported from the reference schema by `scripts/export-catalogue.mjs`.


These tests cover the Postgres reference schema in `supabase/`, which the device database mirrors and the optional server would use. The device database gets its own tests in M2.

Both database files were run on a local Postgres 16 with a stand-in for Supabase's login. They have **not** been run on a real Supabase project yet.

- All 887 exercises load, and loading them twice changes nothing.
- One user cannot read or change another user's workouts.
- The built-in exercises cannot be changed from the app.
- Signed-out access is refused.
- Uploading the same set twice stores it once.
- Deleting an account removes its workouts and custom exercises.

On 17 December 2026 all three database files were run on the local Supabase stack (CLI 3.6.0, Docker), and `supabase test db` passed 16 checks in `supabase/tests`:

- Rest times below 0 or above 30 minutes are refused; superset groups are stored.
- Each user can create, read and change only their own settings; signed-out access is refused.
- The session stats leave out warm-ups and unfinished workouts, take e1RM only from 1 to 12 reps, and show each user only their own rows.
- Deleting an account removes its settings.

Also on 17 December 2026, the exercise categories migration was added and run, and `supabase test db` passed 34 checks across both test files. The 18 new ones:

- Every built-in exercise has a body part and a movement pattern.
- Spot checks: bench press is chest, horizontal push and barbell; Smith machines are their own kind; trap bar and barbell deadlifts share the hinge pattern; close-grip bench is a press; an upright row is a shoulder raise; Olympic lifts are full body; cardio is its own group.
- The fixes hold: flyes are isolation, good mornings pull, a pec deck pushes, EZ-bar curls use the EZ bar, static stretches are timed.
- A custom exercise gets its body part and resistance worked out, may leave the pattern empty, and cannot use an unknown one. Built-in exercises still cannot be changed from the app.

## 13. Sources

- Expo notifications: [SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/notifications/), [SDK 57](https://docs.expo.dev/versions/v57.0.0/sdk/notifications.md), [SDK 59](https://docs.expo.dev/versions/v59.0.0/sdk/notifications.md)
- Expo: [free vs paid Apple account](https://expo.dev/blog/apple-developer-program-explained-free-vs-paid), [Expo Go versions](https://docs.expo.dev/troubleshooting/expo-go-version-mismatch/), [Expo Go sign-in](https://docs.expo.dev/troubleshooting/expo-go-sign-in-required/), [opening published updates in Expo Go](https://expo.dev/changelog/expo-go-loading-changes-may-2026), [pricing](https://expo.dev/pricing)
- Supabase: [pricing](https://supabase.com/pricing), [pausing](https://supabase.com/docs/guides/platform/free-project-pausing), [table access change](https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically), [command line workflow](https://supabase.com/docs/guides/local-development/cli-workflows)
- Neon: [Neon vs Supabase free plans](https://neon.com/guides/neon-vs-supabase-free-plan) (written by Neon)
- Exercises: [free-exercise-db](https://github.com/yuhonas/free-exercise-db)
- Units: [Expo Localization (measurement system; null on the web)](https://docs.expo.dev/versions/latest/sdk/localization/)
- File import: [Expo FileSystem (file handles)](https://docs.expo.dev/versions/latest/sdk/filesystem/), [Expo DocumentPicker](https://docs.expo.dev/versions/latest/sdk/document-picker/), [fflate (streaming unzip)](https://unpkg.com/fflate@0.8.4/README.md)
- Distribution: [Expo Go loading changes, May 2026](https://expo.dev/changelog/expo-go-loading-changes-may-2026), [Android developer verification rollout](https://www.androidauthority.com/android-developer-verification-rollout-sideloading-flow-3653395/), [Android advanced flow](https://9to5google.com/2026/08/18/google-gradually-rolling-out-androids-advanced-sideloading-ahead-of-developer-verification/), [Web push for Home Screen web apps](https://webkit.org/?p=13878), [Apple: web push in web apps](https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers), [expo-sqlite (web needs COOP/COEP)](https://docs.expo.dev/versions/v58.0.0/sdk/sqlite/)
- Video check: [YouTube oEmbed](https://oembed.com/) (public address that answers for videos that exist)
- Contrast: [WCAG 2.2 contrast minimum](https://www.w3.org/TR/WCAG22/#contrast-minimum); touch size: [Apple Human Interface Guidelines, accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
