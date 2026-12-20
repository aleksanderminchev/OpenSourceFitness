// The active workout, settings and timers (SPEC 4.1–4.9, 4.16). Every change is saved to the device at once.
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { useDevice } from '@/db/DeviceProvider';
import { getExerciseUnit, setExerciseUnit, settingsStore } from '@/db/store';
import {
  activeWorkout, deleteWorkout, finishWorkout, getSettings, lastTimeSets, listRoutines, loadWorkout, saveRoutine, saveSettings, saveWorkout, type Settings,
} from '@/db/workouts';
import { pauseRemainingS, pausing } from '@/logic/setKinds';
import { swapInWorkout } from '@/logic/substitution';
import { adjustRest, remainingS, restViewMode, setRestViewMode, skipRest, startRest, type Timer } from '@/logic/timers';
import { unitFor, type WeightUnit } from '@/logic/units';
import { changesFromRoutine, idleEnd, moveDown, moveUp, linkSuperset, routineFromWorkout, startFromRoutine, unlinkSuperset, updateRoutineFrom, type Routine, type Workout } from '@/logic/workout';

import * as A from './actions';
import { asCorner, type Corner } from './gestures';
import { alertScheduler, haptics } from './platform';

export interface BreakTimer {
  startedAt: number;
  /** null: counting up like a stopwatch. */
  endsAt: number | null;
  notificationId: string | null;
}

interface Timers {
  rest: (Timer & { totalS: number }) | null;
  break: BreakTimer | null;
}

interface WorkoutApi {
  workout: Workout | null;
  routines: Routine[];
  settings: Settings;
  timers: Timers;
  now: number;
  minimised: boolean;
  setMinimised: (v: boolean) => void;
  saveSettingsTo: (s: Settings) => void;
  start: (routine?: Routine) => void;
  /** Finish: returns what changed against its saved workout, so the screen can offer Update. */
  finish: () => { routine: Routine | null; changes: string[] };
  discard: () => void;
  updateRoutine: (routine: Routine) => void;
  saveRoutineAs: (r: Routine) => void;
  /** Save as workout (SPEC 4.7): a new saved workout from this one; returns its id. */
  saveAsRoutine: (w: Workout) => string;
  /** The unit this exercise shows in: its own (SPEC 4.16), else the app's. */
  unitOf: (exerciseId: string) => WeightUnit;
  hasOwnUnit: (exerciseId: string) => boolean;
  setUnitOf: (exerciseId: string, unit: WeightUnit | null) => void;
  /** The rest timer as the full view rather than the compact bar; remembered (SPEC 4.1). */
  restFull: boolean;
  setRestFull: (full: boolean) => void;
  /** A change you can take back from the toast: deleting a set, moving a card (SPEC 4.9). */
  editUndoable: (message: string, f: (w: Workout) => Workout) => void;
  undoMessage: string | null;
  undo: () => void;
  dismissUndo: () => void;
  /** Where the break pill sits; it stays there for next time (SPEC 4.1). */
  pillCorner: Corner;
  setPillCorner: (corner: Corner) => void;
  edit: (f: (w: Workout, ids: { newId: () => string; now: string }) => Workout) => void;
  addExercise: (exerciseId: string) => void;
  swap: (cardId: string, exerciseId: string) => void;
  log: (cardId: string, setId: string) => void;
  moveCard: (cardId: string, dir: 'up' | 'down') => void;
  supersetWithNext: (cardId: string) => void;
  unlink: (group: number) => void;
  rest: { adjust: (deltaS: number) => void; skip: () => void };
  breakTimer: { start: (seconds: number | null) => void; stop: () => void };
}

const Ctx = createContext<WorkoutApi | null>(null);
const TIMERS_KEY = 'timers';
const LAST_EDIT_KEY = 'workout_last_edit';

export function WorkoutProvider({ children }: { children: ReactNode }) {
  const { db, deviceId, newId, now: nowIso } = useDevice();
  const kv = useMemo(() => settingsStore(db), [db]);
  const [workout, setWorkout] = useState<Workout | null>(() => activeWorkout(db));
  const [routines, setRoutines] = useState<Routine[]>(() => listRoutines(db));
  const [settings, setSettings] = useState<Settings>(() => getSettings(db));
  const [timers, setTimers] = useState<Timers>(() => JSON.parse(kv.get(TIMERS_KEY) ?? '{"rest":null,"break":null}') as Timers);
  const [minimised, setMinimised] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const alerts = useMemo(() => alertScheduler('Rest over'), []);
  const breakAlerts = useMemo(() => alertScheduler('Break over'), []);
  const wasRunning = useRef(false);
  const wasPausing = useRef(false);
  const [ownUnits, setOwnUnits] = useState<Record<string, WeightUnit | null>>({});
  const [restFull, setRestFullState] = useState(() => restViewMode(kv) === 'full');
  const [undoable, setUndoable] = useState<{ message: string; before: Workout } | null>(null);
  const [pillCorner, setPillCornerState] = useState<Corner>(() => asCorner(kv.get('break_pill_corner')));
  const [lastEdit, setLastEdit] = useState(() => kv.get(LAST_EDIT_KEY));

  // One clock for every countdown; timers are fixed end times, so pausing the app does not upset them.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, []);

  const restLeft = timers.rest ? remainingS(timers.rest, now) : 0;
  useEffect(() => {
    if (wasRunning.current && restLeft === 0) haptics.restOver();
    wasRunning.current = restLeft > 0;
  }, [restLeft]);

  // The rest-pause pause (SPEC 4.8) vibrates when it ends, like the rest timer.
  const pauseLeft = (workout?.exercises ?? []).reduce((left, e) => {
    const p = pausing(e.sets);
    return p ? Math.max(left, pauseRemainingS(p.startedAt, settings.restPauseS, now)) : left;
  }, 0);
  useEffect(() => {
    if (wasPausing.current && pauseLeft === 0) haptics.restOver();
    wasPausing.current = pauseLeft > 0;
  }, [pauseLeft]);

  // In the web app a locked screen stops the rest alert, so the screen stays on during a workout (SPEC 4.15).
  const running = !!workout;
  useEffect(() => {
    if (!running) return undefined;
    void activateKeepAwakeAsync('workout').catch(() => undefined);
    return () => { void deactivateKeepAwake('workout').catch(() => undefined); };
  }, [running]);

  const putTimers = useCallback((t: Timers) => {
    setTimers(t);
    kv.set(TIMERS_KEY, JSON.stringify(t));
  }, [kv]);

  const put = useCallback((w: Workout | null) => {
    setWorkout(w);
    if (!w) return;
    saveWorkout(db, w, deviceId);
    const at = nowIso();
    kv.set(LAST_EDIT_KEY, at);
    setLastEdit(at);
  }, [db, deviceId, kv, nowIso]);

  // A workout left alone for 4 hours ends by itself, so it does not keep the screen awake and run on (SPEC 4.9).
  useEffect(() => {
    if (!workout) return undefined;
    const check = () => {
      const end = idleEnd(workout, lastEdit, Date.now());
      if (!end) return;
      if ('discard' in end) deleteWorkout(db, workout.id);
      else finishWorkout(db, workout.id, end.finishAt);
      setWorkout(null);
      setMinimised(false);
      setUndoable(null);
      if (timers.rest) {
        skipRest(timers.rest, alerts);
        putTimers({ ...timers, rest: null });
      }
    };
    const first = setTimeout(check, 0);
    const every = setInterval(check, 60_000);
    return () => { clearTimeout(first); clearInterval(every); };
  }, [workout, lastEdit, db, timers, alerts, putTimers]);

  const routineOf = useCallback((w: Workout | null) => (w?.routineId ? routines.find((r) => r.id === w.routineId) ?? null : null), [routines]);

  const api = useMemo<WorkoutApi>(() => {
    const ownUnit = (exerciseId: string) => (exerciseId in ownUnits ? ownUnits[exerciseId] : getExerciseUnit(db, exerciseId));
    const ids = { newId, now: nowIso() };
    const restSettings: A.RestSettings = settings;
    return {
      workout, routines, settings, timers, now, minimised, setMinimised,
      saveSettingsTo: (s) => { saveSettings(db, s); setSettings(s); },
      start: (routine) => {
        if (workout) return;
        const id = newId();
        const w = routine
          ? startFromRoutine(routine, Object.fromEntries(routine.exercises.map((e) => [e.exerciseId, lastTimeSets(db, e.exerciseId)])), { workoutId: id, now: nowIso(), newId })
          : { id, startedAt: nowIso(), finishedAt: null, exercises: [] };
        put(w);
        setMinimised(false);
      },
      finish: () => {
        if (!workout) return { routine: null, changes: [] };
        finishWorkout(db, workout.id, nowIso());
        const routine = routineOf(workout);
        const changes = routine ? changesFromRoutine(workout, routine) : [];
        setWorkout(null);
        if (timers.rest) skipRest(timers.rest, alerts);
        putTimers({ ...timers, rest: null });
        return { routine, changes };
      },
      discard: () => {
        if (!workout) return;
        deleteWorkout(db, workout.id);
        setWorkout(null);
      },
      updateRoutine: (routine) => {
        const last = activeOrLast(db, routine.id);
        if (!last) return;
        const updated = updateRoutineFrom(routine, last);
        saveRoutine(db, updated, { deviceId, now: nowIso(), newId });
        setRoutines(listRoutines(db));
      },
      saveRoutineAs: (r) => {
        saveRoutine(db, r, { deviceId, now: nowIso(), newId });
        setRoutines(listRoutines(db));
      },
      saveAsRoutine: (w) => {
        const r = routineFromWorkout(w, { id: newId(), name: w.name ?? `Workout ${new Date(w.startedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}` });
        saveRoutine(db, r, { deviceId, now: nowIso(), newId });
        setRoutines(listRoutines(db));
        return r.id;
      },
      unitOf: (exerciseId) => unitFor(settings, ownUnit(exerciseId)),
      hasOwnUnit: (exerciseId) => ownUnit(exerciseId) !== null,
      setUnitOf: (exerciseId, unit) => {
        setExerciseUnit(db, exerciseId, unit, { deviceId, now: nowIso() });
        setOwnUnits((u) => ({ ...u, [exerciseId]: unit }));
      },
      editUndoable: (message, f) => {
        if (!workout) return;
        setUndoable({ message, before: workout });
        put(f(workout));
      },
      undoMessage: undoable?.message ?? null,
      undo: () => {
        if (undoable && workout?.id === undoable.before.id) put(undoable.before);
        setUndoable(null);
      },
      dismissUndo: () => setUndoable(null),
      pillCorner,
      setPillCorner: (corner) => { kv.set('break_pill_corner', corner); setPillCornerState(corner); },
      restFull,
      setRestFull: (full) => { setRestViewMode(kv, full ? 'full' : 'compact'); setRestFullState(full); },
      edit: (f) => workout && put(f(workout, ids)),
      addExercise: (exerciseId) => workout && put(A.addExercise(workout, exerciseId, lastTimeSets(db, exerciseId), newId)),
      swap: (cardId, exerciseId) => workout && put(swapInWorkout(workout, cardId, exerciseId, newId())),
      log: (cardId, setId) => {
        if (!workout) return;
        const card = workout.exercises.find((e) => e.id === cardId);
        const wasLogged = card?.sets.find((s) => s.id === setId)?.logged;
        const next = A.logSet(workout, cardId, setId, nowIso());
        put(next);
        setNow(Date.now());
        if (wasLogged || !card) return;
        haptics.logged();
        if (!settings.autoStartRest) return;
        const seconds = A.restAfterLogging(next, cardId, setId, { settings: restSettings, lastTime: lastTimeSets(db, card.exerciseId), routine: routineOf(next) });
        if (timers.rest) skipRest(timers.rest, alerts);
        putTimers({ ...timers, rest: seconds > 0 ? { ...startRest(Date.now(), seconds, alerts), totalS: seconds } : null });
      },
      moveCard: (cardId, dir) => workout && put(dir === 'up' ? moveUp(workout, cardId) : moveDown(workout, cardId)),
      supersetWithNext: (cardId) => {
        if (!workout) return;
        const i = workout.exercises.findIndex((e) => e.id === cardId);
        const next = workout.exercises[i + 1];
        if (next) put(linkSuperset(workout, [cardId, next.id]));
      },
      unlink: (group) => workout && put(unlinkSuperset(workout, group)),
      rest: {
        adjust: (deltaS) => timers.rest && putTimers({ ...timers, rest: { ...adjustRest(timers.rest, deltaS, Date.now(), alerts), totalS: Math.max(1, timers.rest.totalS + deltaS) } }),
        skip: () => timers.rest && putTimers({ ...timers, rest: skipRest(timers.rest, alerts) }),
      },
      breakTimer: {
        start: (seconds) => {
          const at = Date.now();
          const endsAt = seconds === null ? null : at + seconds * 1000;
          putTimers({ ...timers, break: { startedAt: at, endsAt, notificationId: endsAt ? breakAlerts.schedule(endsAt) : null } });
        },
        stop: () => {
          if (timers.break?.notificationId) breakAlerts.cancel(timers.break.notificationId);
          putTimers({ ...timers, break: null });
        },
      },
    };
  }, [workout, routines, settings, timers, now, minimised, db, deviceId, newId, nowIso, put, putTimers, routineOf, alerts, breakAlerts, ownUnits, restFull, kv, undoable, pillCorner]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

/** The latest workout started from this saved workout: what Update copies into it. */
function activeOrLast(db: ReturnType<typeof useDevice>['db'], routineId: string): Workout | null {
  const r = db.get<{ id: string }>('select id from workouts where routine_id = ? order by started_at desc limit 1', [routineId]);
  return r ? loadWorkout(db, r.id) : null;
}

export function useWorkout(): WorkoutApi {
  const v = useContext(Ctx);
  if (!v) throw new Error('useWorkout must be used inside <WorkoutProvider>');
  return v;
}

/** m:ss */
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
