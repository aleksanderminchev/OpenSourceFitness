// "How to do it" video links (SPEC 4.5).

/** YouTube search for "<name> exercise form", with every special character encoded ("'" too). */
export function searchUrl(exerciseName: string): string {
  const q = encodeURIComponent(`${exerciseName} exercise form`).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return `https://www.youtube.com/results?search_query=${q}`;
}

export interface VideoChoice {
  url: string;
  kind: 'pinned' | 'chosen' | 'search';
}

/** Your pinned video beats the chosen one, which beats search. */
export function videoFor(exercise: { name: string; chosenUrl?: string | null }, pinnedUrl?: string | null): VideoChoice {
  if (pinnedUrl) return { url: pinnedUrl, kind: 'pinned' };
  if (exercise.chosenUrl) return { url: exercise.chosenUrl, kind: 'chosen' };
  return { url: searchUrl(exercise.name), kind: 'search' };
}
