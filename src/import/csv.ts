// Streaming CSV reader (SPEC 4.13): never holds the whole file, copes with fields split across chunks.
import { notImplemented } from '@/logic/notImplemented';

export interface CsvOptions {
  /** Detected from the first lines when not given: comma, semicolon or tab. */
  delimiter?: ',' | ';' | '\t';
}

/** Rows from a stream of byte chunks. The character set is found from the first bytes (UTF-8 with or without BOM, UTF-16). */
export function readCsv(chunks: AsyncIterable<Uint8Array>, options?: CsvOptions): AsyncIterable<string[]> {
  return notImplemented('readCsv', '4.13');
}

/** The separator used by the first lines of a file. */
export function detectDelimiter(firstLines: string): ',' | ';' | '\t' {
  return notImplemented('detectDelimiter', '4.13');
}
