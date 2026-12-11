import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Rebuilds shard-durations.json, the per-file test times the CI sharding balances on, from one or
 * more vitest JSON reports (`vitest run --reporter=json --outputFile=<file>`). Entries for files
 * that are not in the reports are kept, entries for files that no longer exist are dropped.
 * See docs/TESTING.md, "Rebalancing CI shards".
 */

type VitestJsonReport = {
  testResults: Array<{ name: string; startTime: number; endTime: number }>;
};

const root = fileURLToPath(new URL('..', import.meta.url));
const target = resolve(root, 'shard-durations.json');
const reports = process.argv.slice(2);

if (reports.length === 0) {
  console.error('Usage: pnpm shard-durations <vitest-json-report>...');
  process.exit(1);
}

const durations: Record<string, number> = existsSync(target)
  ? JSON.parse(readFileSync(target, 'utf-8'))
  : {};

let updated = 0;
for (const report of reports) {
  const { testResults }: VitestJsonReport = JSON.parse(readFileSync(report, 'utf-8'));
  for (const file of testResults) {
    // CI reports carry the runner's absolute paths, so cut the key at the package directory.
    const key = file.name
      .split('\\')
      .join('/')
      .replace(/^.*\/integration-tests\//, '');
    durations[key] = Math.round((file.endTime - file.startTime) / 100) / 10;
    updated++;
  }
}

const kept = Object.entries(durations)
  .filter(([file]) => existsSync(resolve(root, file)))
  .sort(([a], [b]) => a.localeCompare(b));

writeFileSync(target, JSON.stringify(Object.fromEntries(kept), null, 2) + '\n');
console.log(
  `${updated} files updated from ${reports.length} report(s); ${kept.length} entries written.`,
);
