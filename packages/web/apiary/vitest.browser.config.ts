import { defineConfig } from 'vitest/config';
import type { BrowserCommand } from 'vitest/node';
import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';
import { playwright } from '@vitest/browser-playwright';
import { renderApiaryPage } from './src/standalone/render-apiary-page';

// The page a server would serve, from the bundle `pnpm build:standalone` wrote. Read here because
// a spec runs in the browser, which has no files.
const standalonePage: BrowserCommand<[]> = () => renderApiaryPage();

// Specs that need a real browser, such as what a CSS variable resolves to: `pnpm test:browser`, and
// the `test browser` check on a pull request. The standalone spec needs `pnpm build:standalone` first.
export default defineConfig({
  plugins: [vanillaExtractPlugin()],
  // Found late through the primitives package otherwise, and the reload that follows fails a run.
  optimizeDeps: { include: ['@vanilla-extract/recipes/createRuntimeFn'] },
  test: {
    include: ['src/**/*.browser.spec.{ts,tsx}'],
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      commands: { standalonePage },
      viewport: { width: 1280, height: 800 },
      instances: [{ browser: 'chromium' }],
    },
  },
});
