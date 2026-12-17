// npm run eval:links: every stored video link is a YouTube address and the video still exists (SPEC 4.5, 8).
// Checked through YouTube's public oEmbed address.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// The chosen videos shipped with the app (src/data/videos.json).
const file = join(__dirname, '..', 'src', 'data', 'videos.json');
const links: { exercise: string; url: string }[] = existsSync(file)
  ? Object.entries(JSON.parse(readFileSync(file, 'utf8')) as Record<string, { url: string }>).map(([exercise, v]) => ({ exercise, url: v.url }))
  : [];

const YOUTUBE = /^https:\/\/(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/)[\w-]{11}/;

async function main() {
  if (!links.length) {
    console.log('Video links: 0 stored, nothing to check yet (chosen links arrive in M2).');
    return;
  }
  let bad = 0;
  for (const { exercise, url } of links) {
    if (!YOUTUBE.test(url)) { console.log(`not a YouTube address  ${exercise}  ${url}`); bad++; continue; }
    const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`);
    if (!res.ok) { console.log(`gone (${res.status})  ${exercise}  ${url}`); bad++; }
  }
  console.log(`Video links: ${links.length - bad} of ${links.length} fine (bar: 100 %)`);
  process.exitCode = bad ? 1 : 0;
}

void main();
