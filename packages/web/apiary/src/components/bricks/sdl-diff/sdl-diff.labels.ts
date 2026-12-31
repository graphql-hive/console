export type SdlDiffLabels = {
  /** Shown instead of the diff when the documents are too large to compare. */
  tooLarge: string;
  /** The row that stands for a folded run of unchanged lines. */
  unchangedLines: (lines: number) => string;
  /** The tooltip on that row. */
  showLines: string;
  /** Names the diff for assistive technology. */
  diff: string;
  /** Read before an added and a removed line, which show as + and − on screen. */
  added: string;
  removed: string;
};

export const defaultSdlDiffLabels: SdlDiffLabels = {
  tooLarge: 'This diff is too large to show.',
  unchangedLines: lines => `${lines.toLocaleString()} unchanged lines`,
  showLines: 'Show these lines',
  diff: 'Schema changes',
  added: 'Added',
  removed: 'Removed',
};
