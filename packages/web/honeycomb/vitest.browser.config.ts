import { defineConfig } from 'vitest/config';
import type { BrowserCommand } from 'vitest/node';
import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';
import { playwright } from '@vitest/browser-playwright';

type MouseStep = { x: number; y: number; press?: boolean; release?: boolean };

/**
 * Moves the mouse through points in the test page's own coordinates, in small steps like a hand,
 * without Playwright's wait for an element to be "actionable": backdrops and reveals are part of
 * what the specs test. Called through `src/testing/pointer.ts`.
 */
const mouse: BrowserCommand<[steps: MouseStep[], width: number]> = async (
  context,
  steps,
  width,
) => {
  const { page } = context;
  const box = await context.iframe.owner().boundingBox();
  if (!box) {
    throw new Error('The test page is not on screen');
  }
  const scale = box.width / width;
  for (const step of steps) {
    await page.mouse.move(box.x + step.x * scale, box.y + step.y * scale, { steps: 8 });
    if (step.press) {
      await page.mouse.down();
    }
    if (step.release) {
      await page.mouse.up();
    }
  }
};

// The specs where the engines differ: hover media queries, `:has()` and pointer events.
const everyEngine = ['block', 'dashboard', 'pins'].map(name => `src/**/${name}.browser.spec.tsx`);

// Interaction specs run in a real browser, where layout, hover, focus and pointer events behave as
// they do for people: all of them in Chromium, and the ones above in Firefox and WebKit too.
// `pnpm test:browser`, and the `test / browser` check on a pull request.
export default defineConfig({
  plugins: [vanillaExtractPlugin()],
  // Found late through the primitives package otherwise, and the reload that follows fails a run.
  optimizeDeps: { include: ['@vanilla-extract/recipes/createRuntimeFn'] },
  test: {
    globals: true,
    include: ['src/**/*.browser.spec.tsx'],
    setupFiles: ['src/testing/setup.ts'],
    // The files share one mouse in each browser.
    fileParallelism: false,
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      commands: { mouse },
      viewport: { width: 1280, height: 800 },
      instances: [
        { browser: 'chromium' },
        { browser: 'firefox', include: everyEngine },
        { browser: 'webkit', include: everyEngine },
      ],
    },
  },
});
