import { createRequire } from 'node:module';
import type { Plugin } from 'vite';
import tsconfigPaths from 'vite-tsconfig-paths';
import { defaultExclude, defineConfig } from 'vitest/config';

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
];

export default defineConfig({
  plugins: [singleGraphQLInstance],
  resolve: { tsconfigPaths: true },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'node',
          exclude: [...exclude, ...domPackages.map(dir => `${dir}/**`)],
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
