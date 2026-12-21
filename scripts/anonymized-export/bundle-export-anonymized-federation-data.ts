/**
 * Bundles `export-anonymized-federation-data.ts` with all of its dependencies (anonymizer,
 * `@hive/postgres`, `@hive/clickhouse`, slonik, graphql, zod) into a single ESM file that only
 * needs Node.js, e.g. to copy it onto a machine that can reach the databases.
 *
 * Usage:
 *   pnpm tsx scripts/anonymized-export/bundle-export-anonymized-federation-data.ts [--out <file>]
 *   (default: scripts/anonymized-export/dist/export-anonymized-federation-data.mjs, gitignored)
 *
 * Then, on the target machine:
 *   HIVE_ANON_KEY=... POSTGRES_HOST=... node export-anonymized-federation-data.mjs --out ./export
 */
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { build } from 'esbuild';

const entry = fileURLToPath(new URL('./export-anonymized-federation-data.ts', import.meta.url));
const defaultOut = fileURLToPath(
  new URL('./dist/export-anonymized-federation-data.mjs', import.meta.url),
);

const { values } = parseArgs({ options: { out: { type: 'string', default: defaultOut } } });

await build({
  entryPoints: [entry],
  outfile: values.out,
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  // CommonJS dependencies (slonik, pg) call `require`, which ESM output doesn't have.
  banner: { js: readFileSync(new URL('../banner.js', import.meta.url), 'utf8') },
  // Optional native binding that `pg` only loads when asked to.
  external: ['pg-native'],
  legalComments: 'none',
  logLevel: 'warning',
});

const size = (statSync(values.out).size / 1024 / 1024).toFixed(1);
console.log(`${values.out} (${size} MB)`);
