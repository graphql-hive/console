/** A list with more objects than this starts with each of them folded to one line. */
export const FOLD_LISTS_OVER = 10;

const MOST_FOLDS = 2000;

/**
 * The ranges to fold in a JSON text so a long list reads as one line per item: the inside of every
 * object that sits directly in a list of more than `over` objects. Read from the text itself, so it
 * works on a response that is still arriving.
 */
export const listFolds = (text: string, over = FOLD_LISTS_OVER) => {
  const folds: { from: number; to: number }[] = [];
  const open: { list: boolean; from: number; objects: { from: number; to: number }[] }[] = [];
  let inString = false;

  for (let at = 0; at < text.length && folds.length < MOST_FOLDS; at += 1) {
    const char = text[at];
    if (inString) {
      if (char === '\\') at += 1;
      else if (char === '"') inString = false;
    } else if (char === '"') {
      inString = true;
    } else if (char === '{' || char === '[') {
      open.push({ list: char === '[', from: at + 1, objects: [] });
    } else if (char === '}' || char === ']') {
      const closed = open.pop();
      if (!closed) break;
      if (closed.list) {
        if (closed.objects.length > over) folds.push(...closed.objects);
      } else {
        const parent = open[open.length - 1];
        // An object on one line already has nothing to fold.
        if (parent?.list && text.slice(closed.from, at).includes('\n')) {
          parent.objects.push({ from: closed.from, to: at });
        }
      }
    }
  }

  return folds.slice(0, MOST_FOLDS).sort((a, b) => a.from - b.from);
};

/**
 * What a folded object shows between its braces: its first property and an ellipsis, so a folded
 * list reads as one name per line. A first property that opens another level is shown shut.
 */
export const foldLine = (inside: string) => {
  const first =
    inside
      .split('\n')
      .find(line => line.trim() !== '')
      ?.trim() ?? '';
  if (first === '') return ' … ';
  if (first.endsWith('{')) return ` ${first}…}, … `;
  if (first.endsWith('[')) return ` ${first}…], … `;
  return ` ${first} … `;
};

/** The length of the longest list anywhere in a value, or 0 when it holds none. */
export const longestList = (value: unknown): number => {
  if (Array.isArray(value)) {
    return Math.max(value.length, ...value.map(longestList));
  }
  if (typeof value === 'object' && value !== null) {
    return Math.max(0, ...Object.values(value).map(longestList));
  }
  return 0;
};

/** A size in bytes as B, kB or MB. */
export const byteSize = (bytes: number) => {
  if (bytes < 1000) return `${bytes} B`;
  if (bytes < 1_000_000) return `${(bytes / 1000).toFixed(bytes < 10_000 ? 1 : 0)} kB`;
  return `${(bytes / 1_000_000).toFixed(1)} MB`;
};
