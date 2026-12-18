// Shared types for the app's logic (SPEC 4, 6). Weights are kilograms, distances metres, times seconds.

export type Resistance = 'barbell' | 'smith' | 'machine' | 'cable' | 'dumbbell' | 'body weight' | 'bands' | 'other';
export type BodyPart = 'chest' | 'back' | 'shoulders' | 'arms' | 'legs' | 'core' | 'neck' | 'full body' | 'cardio' | 'other';
export type TrackingType = 'weight_reps' | 'reps' | 'duration' | 'weight_duration' | 'distance_duration';

export interface Exercise {
  id: string;
  name: string;
  category: string;
  trackingType: TrackingType;
  equipment: string;
  level: string | null;
  force: 'push' | 'pull' | 'static' | null;
  mechanic: 'compound' | 'isolation' | null;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  pattern: string | null;
  bodyPart: BodyPart;
  resistance: Resistance;
  instructions?: string[];
  /** Your own exercise rather than a built-in one. */
  custom?: boolean;
  archived?: boolean;
}

/** One exercise in one finished workout, summarised (SPEC 6, exercise_session_stats). */
export interface SessionStat {
  exerciseId: string;
  date: string; // ISO date
  workingSets: number;
  avgReps: number;
  avgWeightKg: number;
  topWeightKg: number;
  bestE1rmKg: number | null;
  volumeKg: number;
}

export type SetKind = 'normal' | 'drop' | 'rest_pause';

export interface LoggedSet {
  id: string;
  kind: SetKind;
  /** For drops and mini-sets: the top set they belong to. */
  parentSetId?: string | null;
  weightKg: number | null;
  reps: number | null;
  isWarmup?: boolean;
  toFailure?: boolean;
  partialReps?: number;
  loggedAt?: string; // ISO time
}
