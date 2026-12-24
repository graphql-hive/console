/** "1 field", "3 fields". Pass `many` when adding an s is wrong. */
export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`;

/** "240 ms" under a second, "1.2 s" from there. */
export const duration = (ms: number) => (ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`);
