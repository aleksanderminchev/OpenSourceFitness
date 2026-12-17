// The rules every "feel it" text must pass before it is loaded (SPEC 4.5, 8 "Feel it" eval).
import { notImplemented } from './notImplemented';

export interface FeelIt {
  feelWhere: string;
  cues: string[];
  watchOut: string;
}

export interface FeelItRules {
  minCues: number;
  maxCues: number;
  maxCueChars: number;
  /** Phrases that must never appear: whole words, case ignored ("cure" does not match "secure"). */
  banned: string[];
  /** Everyday words for each catalogue muscle, so "feel it in" can be checked against the main muscles. */
  muscleWords: Record<string, string[]>;
}

export interface FeelItCheck {
  ok: boolean;
  problems: string[];
}

/** Checks one text against the rules, for an exercise with these main muscles. */
export function checkFeelIt(text: FeelIt, primaryMuscles: string[], rules: FeelItRules): FeelItCheck {
  return notImplemented('checkFeelIt', '4.5');
}
