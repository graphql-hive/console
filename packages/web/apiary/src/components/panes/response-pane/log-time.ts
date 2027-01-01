const clock = new Intl.DateTimeFormat('en', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

/** A moment as a wall clock time, for a log's first column. */
export const time = (at: number) => clock.format(at);
