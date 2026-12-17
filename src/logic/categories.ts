// Body part and kind of resistance, worked out the same way as the reference schema's generated columns
// (supabase/migrations/*_exercise_categories.sql), so custom exercises on the device get them too (SPEC 4.10).
import type { BodyPart, Resistance } from './types';

const MUSCLE_TO_PART: Record<string, BodyPart> = {
  chest: 'chest',
  lats: 'back',
  'middle back': 'back',
  'lower back': 'back',
  traps: 'back',
  shoulders: 'shoulders',
  biceps: 'arms',
  triceps: 'arms',
  forearms: 'arms',
  quadriceps: 'legs',
  hamstrings: 'legs',
  glutes: 'legs',
  calves: 'legs',
  adductors: 'legs',
  abductors: 'legs',
  abdominals: 'core',
  neck: 'neck',
};

export const MUSCLES = Object.keys(MUSCLE_TO_PART).sort();

export const PATTERNS = [
  'horizontal_push', 'vertical_push', 'horizontal_pull', 'vertical_pull',
  'squat', 'lunge', 'hinge', 'hip_extension', 'knee_extension', 'knee_flexion',
  'hip_abduction', 'hip_adduction', 'calf_raise',
  'chest_fly', 'shoulder_raise', 'rear_delt', 'shrug',
  'elbow_flexion', 'elbow_extension', 'wrist', 'neck',
  'core_flexion', 'core_rotation', 'core_stability',
  'olympic', 'carry', 'jump', 'cardio', 'mobility', 'other',
] as const;

export const EQUIPMENT = [
  'barbell', 'e-z curl bar', 'dumbbell', 'kettlebells', 'machine', 'cable', 'body only', 'bands',
  'medicine ball', 'exercise ball', 'foam roll', 'other',
] as const;

export function bodyPartOf(e: { category: string; primaryMuscles: string[] }): BodyPart {
  if (e.category === 'cardio') return 'cardio';
  if (e.category === 'olympic weightlifting' || e.category === 'strongman') return 'full body';
  return MUSCLE_TO_PART[e.primaryMuscles[0] ?? ''] ?? 'other';
}

export function resistanceOf(e: { name: string; equipment: string }): Resistance {
  if (/smith/i.test(e.name)) return 'smith';
  switch (e.equipment) {
    case 'barbell':
    case 'e-z curl bar':
      return 'barbell';
    case 'machine':
      return 'machine';
    case 'cable':
      return 'cable';
    case 'dumbbell':
    case 'kettlebells':
      return 'dumbbell';
    case 'body only':
      return 'body weight';
    case 'bands':
      return 'bands';
    default:
      return 'other';
  }
}

/** "horizontal_push" → "horizontal push". */
export const patternLabel = (p: string | null) => (p ?? 'other').replace(/_/g, ' ');
