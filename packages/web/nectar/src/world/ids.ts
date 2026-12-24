/** A 32-bit hash of a text, the same on every load. */
export function hash(text: string, seed = 0): number {
  let value = 0x811c9dc5 ^ seed;
  for (let index = 0; index < text.length; index++) {
    value ^= text.charCodeAt(index);
    value = Math.imul(value, 0x01000193);
  }
  return value >>> 0;
}

const hex = (text: string, seed: number) => hash(text, seed).toString(16).padStart(8, '0');

/**
 * An id in the shape the API gives (a UUID), made from where the thing is in the world, so it is
 * the same on every load and nobody has to write one.
 */
export function idOf(...path: string[]): string {
  const key = path.join('/');
  const digits = hex(key, 1) + hex(key, 2) + hex(key, 3) + hex(key, 4);
  return [
    digits.slice(0, 8),
    digits.slice(8, 12),
    `4${digits.slice(13, 16)}`,
    `a${digits.slice(17, 20)}`,
    digits.slice(20, 32),
  ].join('-');
}

let runs = new Map<string, number>();

/** The next number in a run, for the id of something made in the session. */
export function nextOf(run: string): number {
  const next = (runs.get(run) ?? 0) + 1;
  runs.set(run, next);
  return next;
}

/**
 * Counts on a session's own runs from here on. Answers are made one at a time, so each session
 * names its runs before it answers, and two sessions on one page never share a number.
 */
export function countOn(own: Map<string, number>): void {
  runs = own;
}
