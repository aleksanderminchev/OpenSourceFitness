// "How to do it" video links (SPEC 4.5).
import { notImplemented } from './notImplemented';

/** YouTube search for "<name> exercise form", with every special character encoded. */
export function searchUrl(exerciseName: string): string {
  return notImplemented('searchUrl', '4.5');
}

export interface VideoChoice {
  url: string;
  kind: 'pinned' | 'chosen' | 'search';
}

/** Your pinned video beats the chosen one, which beats search. */
export function videoFor(exercise: { name: string; chosenUrl?: string | null }, pinnedUrl?: string | null): VideoChoice {
  return notImplemented('videoFor', '4.5');
}
