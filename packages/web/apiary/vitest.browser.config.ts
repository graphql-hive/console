import { defineConfig } from 'vitest/config';
import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';
import { playwright } from '@vitest/browser-playwright';

// Specs that need a real browser, such as what a CSS variable resolves to: `pnpm test:browser`, and
// the `test browser` check on a pull request.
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
      viewport: { width: 1280, height: 800 },
      instances: [{ browser: 'chromium' }],
    },
  },
});
