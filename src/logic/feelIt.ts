// The rules every "feel it" text must pass before it is loaded (SPEC 4.5, 8 "Feel it" eval).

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

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Whole words or phrases, case ignored: "cure" does not match "secure". */
const hasPhrase = (text: string, phrase: string) => new RegExp(`(^|[^a-z0-9])${escape(phrase.toLowerCase())}($|[^a-z0-9])`).test(text.toLowerCase());

/** Checks one text against the rules, for an exercise with these main muscles. */
export function checkFeelIt(text: FeelIt, primaryMuscles: string[], rules: FeelItRules): FeelItCheck {
  const problems: string[] = [];
  const words = primaryMuscles.flatMap((m) => [m, ...(rules.muscleWords[m] ?? [])]);
  if (!words.some((w) => hasPhrase(text.feelWhere, w))) problems.push(`"Feel it in" names none of the main muscles (${primaryMuscles.join(', ')})`);
  if (text.cues.length < rules.minCues || text.cues.length > rules.maxCues) problems.push(`${text.cues.length} cues; ${rules.minCues} to ${rules.maxCues} wanted`);
  text.cues.forEach((c, i) => {
    if (c.length >= rules.maxCueChars) problems.push(`Cue ${i + 1} is ${c.length} characters; under ${rules.maxCueChars} wanted`);
  });
  if (!text.watchOut.trim()) problems.push('No "watch out" line');
  const all = [text.feelWhere, ...text.cues, text.watchOut].join(' \n ');
  for (const b of rules.banned) if (hasPhrase(all, b)) problems.push(`Banned phrase: "${b}"`);
  return { ok: problems.length === 0, problems };
}
