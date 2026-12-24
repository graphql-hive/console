import { createRequire } from 'node:module';
import type { Plugin } from 'vite';
import tsconfigPaths from 'vite-tsconfig-paths';
import { defaultExclude, defineConfig } from 'vitest/config';
import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';

// graphql@17 publishes several builds behind export conditions (CJS, ESM, a `__dev__` build). Vite
// picks a different one than Node does for the dependencies it loads natively, so two graphql
// instances end up in the same process and schemas fail the "from another module or realm" check.
// Resolve graphql the way Node does, so both sides share one instance.
const rootRequire = createRequire(import.meta.url);
const singleGraphQLInstance: Plugin = {
  name: 'single-graphql-instance',
  enforce: 'pre',
  resolveId(id) {
    if (id === 'graphql' || id.startsWith('graphql/')) {
      return rootRequire.resolve(id);
    }
    return null;
  },
};

// A compiled vanilla-extract file bakes in values from the modules it imports (the design tokens),
// so its own source is not a complete cache key: after a token change Vitest would keep serving the
// old class names. These files are cheap to compile, so they are never persisted between runs.
const noStyleFileCache: Plugin = {
  name: 'no-vanilla-extract-module-cache',
  configureVitest({ defineCacheKeyGenerator }) {
    defineCacheKeyGenerator(({ id }) => (id.includes('.css.ts') ? false : undefined));
  },
};

// Specs under these packages render React components in jsdom or happy-dom (each file names its
// environment). They form the `dom` project so a service change can skip them with
// `--project node`, and they run on worker threads, which start faster than forked processes for
// this many short files. Isolation stays on: these specs share no module state safely.
const domPackages = ['packages/web/app', 'packages/libraries/laboratory'];
const exclude = [
  ...defaultExclude,
  'e2e',
  'integration-tests',
  'packages/migrations/test',
  'docker/.hive-dev',
  // Honeycomb's interaction specs need a real browser: `pnpm test:browser` in packages/web/honeycomb.
  '**/*.browser.spec.{ts,tsx}',
];

export default defineConfig({
  plugins: [singleGraphQLInstance, vanillaExtractPlugin(), noStyleFileCache],
  resolve: { tsconfigPaths: true },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'node',
          exclude: [
            ...exclude,
            ...domPackages.map(dir => `${dir}/**`),
            'packages/web/apiary/**',
            'packages/web/{honeycomb,honeycomb-primitives}/src/**/*.spec.tsx',
          ],
        },
      },
      {
        extends: true,
        test: {
          name: 'dom',
          include: domPackages.map(dir => `${dir}/**/*.spec.{ts,tsx}`),
          pool: 'threads',
        },
      },
      {
        // Apiary's specs render CodeMirror, so they run in jsdom with the package's own setup.
        extends: true,
        test: {
          name: 'apiary',
          include: ['packages/web/apiary/src/**/*.spec.{ts,tsx}'],
          environment: 'jsdom',
          setupFiles: [
            new URL('./packages/web/apiary/src/test-setup.ts', import.meta.url).pathname,
          ],
          // Inlined so their `graphql` import goes through the single-instance plugin above.
          server: { deps: { inline: ['graphql-language-service', '@graphql-tools/executor'] } },
        },
      },
      {
        // Honeycomb's keyboard and focus specs render components, so they run in jsdom.
        extends: true,
        test: {
          name: 'honeycomb',
          include: ['packages/web/{honeycomb,honeycomb-primitives}/src/**/*.spec.tsx'],
          environment: 'jsdom',
          setupFiles: [
            new URL('./packages/web/honeycomb/src/testing/jsdom-setup.ts', import.meta.url)
              .pathname,
          ],
        },
      },
    ],
    alias: {
      '@graphql-hive/core': new URL('./packages/libraries/core/src/index.ts', import.meta.url)
        .pathname,
      // Both packages publish from `dist`, which tests do not build; resolve them from source so a
      // spec that pulls one in (directly or through the app's route tree) needs no build step.
      '@graphql-hive/laboratory': new URL(
        './packages/libraries/laboratory/src/index.tsx',
        import.meta.url,
      ).pathname,
    },
    globals: true,
    exclude,
    setupFiles: [new URL('./scripts/serializer.ts', import.meta.url).pathname],
  },
});
