import { commands } from 'vitest/browser';

type MouseStep = { x: number; y: number; press?: boolean; release?: boolean };

// The command lives in vitest.browser.config.ts.
declare module 'vitest/browser' {
  interface BrowserCommands {
    mouse: (steps: MouseStep[], width: number) => Promise<void>;
  }
}

type At = HTMLElement | { x: number; y: number };

const point = (at: At) => {
  if (!(at instanceof HTMLElement)) {
    return at;
  }
  const box = at.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
};

const move = (steps: MouseStep[]) => commands.mouse(steps, window.innerWidth);

export const pointer = {
  /** Moves the mouse over `at`, which is measured when the move starts. */
  hover: (at: At) => move([point(at)]),
  /** A click wherever `at` is, on whatever is on top there. */
  click: (at: At) => move([{ ...point(at), press: true, release: true }]),
  press: (at: At) => move([{ ...point(at), press: true }]),
  release: (at: At) => move([{ ...point(at), release: true }]),
  /** Presses on `from`, moves over each of `over` and lets go on the last. */
  async drag(from: At, ...over: At[]): Promise<void> {
    await pointer.press(from);
    for (const at of over) {
      await pointer.hover(at);
    }
    await pointer.release(over.at(-1) ?? from);
  },
};
