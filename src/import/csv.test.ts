import { detectDelimiter, readCsv } from './csv';

async function* chunksOf(bytes: Uint8Array, size: number) {
  for (let i = 0; i < bytes.length; i += size) yield bytes.slice(i, i + size);
}

async function* splitAt(bytes: Uint8Array, at: number) {
  yield bytes.slice(0, at);
  yield bytes.slice(at);
}

async function collect(rows: AsyncIterable<string[]>) {
  const out: string[][] = [];
  for await (const r of rows) out.push(r);
  return out;
}

const utf8 = (s: string) => new TextEncoder().encode(s);

const sample = 'week,day,exercise,notes\n1,Upper A,"Bench Press, paused","Say ""pause""\non the chest"\n1,Upper A,Row,\n';
const expected = [
  ['week', 'day', 'exercise', 'notes'],
  ['1', 'Upper A', 'Bench Press, paused', 'Say "pause"\non the chest'],
  ['1', 'Upper A', 'Row', ''],
];

describe('streaming CSV (SPEC 4.13)', () => {
  it('quotes, quotes inside quotes, and line breaks inside quotes', async () => {
    expect(await collect(readCsv(chunksOf(utf8(sample), 1 << 16)))).toEqual(expected);
  });

  it('gives the same rows when the file is split at every byte position', async () => {
    const bytes = utf8(sample);
    for (let at = 1; at < bytes.length; at++) {
      expect(await collect(readCsv(splitAt(bytes, at)))).toEqual(expected);
    }
  });

  it('a multi-byte character split across chunks', async () => {
    const bytes = utf8('name\nÜbung – Kniebeuge\n');
    for (let at = 1; at < bytes.length; at++) {
      expect(await collect(readCsv(splitAt(bytes, at)))).toEqual([['name'], ['Übung – Kniebeuge']]);
    }
  });

  it('UTF-8 with a BOM', async () => {
    const bytes = new Uint8Array([0xef, 0xbb, 0xbf, ...utf8('a,b\n1,2\n')]);
    expect(await collect(readCsv(chunksOf(bytes, 3)))).toEqual([['a', 'b'], ['1', '2']]);
  });

  it('UTF-16 little endian with a BOM', async () => {
    const text = 'a,b\n1,2\n';
    const bytes = new Uint8Array(2 + text.length * 2);
    bytes[0] = 0xff;
    bytes[1] = 0xfe;
    for (let i = 0; i < text.length; i++) bytes[2 + i * 2] = text.charCodeAt(i);
    expect(await collect(readCsv(chunksOf(bytes, 5)))).toEqual([['a', 'b'], ['1', '2']]);
  });

  it('semicolons and tabs, found from the first lines', () => {
    expect(detectDelimiter('week;day;exercise;weight\n1;A;Squat;82,5')).toBe(';');
    expect(detectDelimiter('week\tday\texercise')).toBe('\t');
    expect(detectDelimiter('week,day,exercise')).toBe(',');
  });

  it('semicolon files keep decimal commas inside fields', async () => {
    expect(await collect(readCsv(chunksOf(utf8('a;b\n82,5;3\n'), 4)))).toEqual([['a', 'b'], ['82,5', '3']]);
  });

  it('Windows line endings', async () => {
    expect(await collect(readCsv(chunksOf(utf8('a,b\r\n1,2\r\n'), 2)))).toEqual([['a', 'b'], ['1', '2']]);
  });
});
