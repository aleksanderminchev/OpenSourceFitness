// Feel-it texts and chosen videos shipped with the app (SPEC 4.5). Generated: scripts/draft-feel-it.mjs, src/data/videos.json.
import feel from '@/data/feel-it.json';
import videos from '@/data/videos.json';

import type { FeelIt } from './feelIt';

export interface ShippedFeelIt extends FeelIt {
  /** "written": one by one for a common exercise; "pattern": drafted from its movement pattern. */
  source: 'written' | 'pattern';
  reviewed: boolean;
}

const texts = feel as Record<string, ShippedFeelIt>;

export function feelItFor(exerciseId: string): ShippedFeelIt | null {
  return texts[exerciseId] ?? null;
}

export interface ChosenVideo {
  url: string;
  title: string;
  channel: string;
  /** Found and checked to exist and match by title; nobody has watched it yet. */
  watched: boolean;
}

const chosen = videos as Record<string, ChosenVideo>;

/** The chosen how-to video for a built-in exercise, if there is one (SPEC 4.5). */
export function chosenVideoFor(exerciseId: string): ChosenVideo | null {
  return chosen[exerciseId] ?? null;
}
