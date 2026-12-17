import { searchUrl, videoFor } from './video';

describe('video links (SPEC 4.5)', () => {
  it('builds the search link', () => {
    expect(searchUrl('Barbell Squat')).toBe('https://www.youtube.com/results?search_query=Barbell%20Squat%20exercise%20form');
  });

  it('encodes "/", "&" and "\'" in names', () => {
    expect(searchUrl("Farmer's Walk / Carry & Hold")).toBe(
      'https://www.youtube.com/results?search_query=Farmer%27s%20Walk%20%2F%20Carry%20%26%20Hold%20exercise%20form',
    );
  });

  it('a pinned video beats a chosen one, which beats search', () => {
    const ex = { name: 'Barbell Squat', chosenUrl: 'https://www.youtube.com/watch?v=chosen' };
    expect(videoFor(ex, 'https://youtu.be/pinned')).toEqual({ url: 'https://youtu.be/pinned', kind: 'pinned' });
    expect(videoFor(ex, null)).toEqual({ url: 'https://www.youtube.com/watch?v=chosen', kind: 'chosen' });
    expect(videoFor({ name: 'Barbell Squat' }).kind).toBe('search');
  });
});
