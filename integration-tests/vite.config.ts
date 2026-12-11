import { readFileSync } from 'node:fs';
import { relative } from 'node:path';
import { defaultExclude, defaultInclude, defineConfig } from 'vitest/config';
import { BaseSequencer, type TestSpecification } from 'vitest/node';

const setupFiles = ['../scripts/serializer.ts', './expect.ts'];

if (!process.env.RUN_AGAINST_LOCAL_SERVICES) {
  setupFiles.unshift('dotenv/config');
} else {
  setupFiles.unshift('./local-dev.ts');
}

const RUN_MEMORY_LEAKS_TESTS = process.env.RUN_MEMORY_LEAKS_TESTS === '1';

const exclude = RUN_MEMORY_LEAKS_TESTS
  ? defaultExclude
  : [...defaultExclude, 'tests/api/memory-leaks.spec.ts'];

const include = RUN_MEMORY_LEAKS_TESTS ? ['tests/api/memory-leaks.spec.ts'] : defaultInclude;

/**
 * `--shard` assigns files by path hash, which left one CI shard with three times the test time of
 * another. This packs files into shards by their last measured duration instead (longest first,
 * into the emptiest shard); a file missing from the map counts as the median. Every shard computes
 * the same assignment because it starts from the same sorted file list. Rebuild
 * shard-durations.json with `pnpm shard-durations` when the balance drifts (docs/TESTING.md).
 */
class DurationBalancedSequencer extends BaseSequencer {
  override async shard(files: TestSpecification[]): Promise<TestSpecification[]> {
    const { index, count } = this.ctx.config.shard ?? { index: 1, count: 1 };
    if (count === 1) {
      return files;
    }
    const durations: Record<string, number> = JSON.parse(
      readFileSync(new URL('./shard-durations.json', import.meta.url), 'utf-8'),
    );
    const known = Object.values(durations).sort((a, b) => a - b);
    const median = known[Math.floor(known.length / 2)] ?? 1;
    const weighted = files
      .map(spec => ({
        spec,
        key: relative(this.ctx.config.root, spec.moduleId),
        weight: durations[relative(this.ctx.config.root, spec.moduleId)] ?? median,
      }))
      .sort((a, b) => b.weight - a.weight || a.key.localeCompare(b.key));
    const shards = Array.from({ length: count }, () => ({
      load: 0,
      specs: [] as TestSpecification[],
    }));
    for (const { spec, weight } of weighted) {
      const emptiest = shards.reduce((min, shard) => (shard.load < min.load ? shard : min));
      emptiest.load += weight;
      emptiest.specs.push(spec);
    }
    return shards[index - 1].specs;
  }
}

export default defineConfig({
  ssr: { resolve: { conditions: ['module-sync'] } },
  test: {
    globals: true,
    sequence: { sequencer: DurationBalancedSequencer },
    alias: {
      'testkit/gql/graphql': new URL('./testkit/gql/graphql.ts', import.meta.url).pathname,
      'testkit/graphql': new URL('./testkit/graphql.ts', import.meta.url).pathname,
      'testkit/gql': new URL('./testkit/gql/index.ts', import.meta.url).pathname,
      'testkit/flow': new URL('./testkit/flow.ts', import.meta.url).pathname,
      'testkit/utils': new URL('./testkit/utils.ts', import.meta.url).pathname,
      'testkit/seed': new URL('./testkit/seed.ts', import.meta.url).pathname,
      'testkit/auth': new URL('./testkit/auth.ts', import.meta.url).pathname,
      'testkit/usage': new URL('./testkit/usage.ts', import.meta.url).pathname,
      'testkit/registry-models': new URL('./testkit/registry-models.ts', import.meta.url).pathname,
      'testkit/mock-server': new URL('./testkit/mock-server.ts', import.meta.url).pathname,
      'testkit/clickhouse': new URL('./testkit/clickhouse.ts', import.meta.url).pathname,
      '@hive/service-common': new URL(
        '../packages/services/service-common/src/index.ts',
        import.meta.url,
      ).pathname,
      '@hive/server/supertokens-at-home/shared': new URL(
        '../packages/services/server/src/supertokens-at-home/shared.ts',
        import.meta.url,
      ).pathname,
      '@hive/api/modules/auth/lib/supertokens-at-home/crypto': new URL(
        '../packages/services/api/src/modules/auth/lib/supertokens-at-home/crypto.ts',
        import.meta.url,
      ).pathname,
    },
    setupFiles,
    testTimeout: 90_000,
    exclude,
    include,
  },
});
