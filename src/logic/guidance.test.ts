import common from '@/data/common.json';
import videos from '@/data/videos.json';

import { catalogue } from './catalogue';
import { chosenVideoFor, feelItFor } from './guidance';
import { videoFor } from './video';

describe('shipped guidance (SPEC 4.5)', () => {
  it('every built-in exercise has a feel-it text, marked draft until reviewed', () => {
    const missing = catalogue.filter((e) => !feelItFor(e.id)).map((e) => e.id);
    expect(missing).toEqual([]);
    expect(catalogue.every((e) => feelItFor(e.id)!.reviewed === false)).toBe(true);
  });

  it('the 60 most common exercises have texts written one by one', () => {
    expect(common).toHaveLength(60);
    expect(common.filter((id) => feelItFor(id)?.source !== 'written')).toEqual([]);
  });

  it('every chosen video is a YouTube address for a built-in exercise', () => {
    const ids = new Set(catalogue.map((e) => e.id));
    for (const [id, v] of Object.entries(videos as Record<string, { url: string }>)) {
      expect(ids.has(id)).toBe(true);
      expect(v.url).toMatch(/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/);
    }
  });

  it('a chosen video is used unless you pinned your own', () => {
    const id = Object.keys(videos)[0];
    const chosen = chosenVideoFor(id)!;
    expect(videoFor({ name: 'x', chosenUrl: chosen.url }).kind).toBe('chosen');
    expect(videoFor({ name: 'x', chosenUrl: chosen.url }, 'https://youtu.be/abcdefghijk').kind).toBe('pinned');
  });
});
