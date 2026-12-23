import type { RawReport } from '@hive/usage-common';
import { createProcessor } from '../src/processor';
import { joinIntoSingleMessage, registryOrder } from '../src/serializer';

const timestamp = 1_643_892_203_027;
const expiresAt = 1_643_892_206_037;

function buildReport(fields: string[]): RawReport {
  return {
    id: '00000000-0000-4000-8000-000000000000',
    target: 'attacker-target',
    organization: 'attacker-organization',
    size: 1,
    map: {
      key1: {
        key: 'key1',
        operation: 'query op { field }',
        operationName: 'op',
        fields,
      },
    },
    operations: [
      {
        operationMapKey: 'key1',
        timestamp,
        expiresAt,
        execution: { ok: true, duration: 1, errorsTotal: 0 },
      },
    ],
    subscriptionOperations: [],
  };
}

/** Splits CSV into rows and unquoted columns the way ClickHouse's `FORMAT CSV` does (RFC 4180). */
function parseCsv(csv: string): string[][] {
  const rows: string[][] = [['']];
  let quoted = false;

  for (let i = 0; i < csv.length; i++) {
    const char = csv[i];
    const row = rows[rows.length - 1];

    if (char === '"' && quoted && csv[i + 1] === '"') {
      row[row.length - 1] += '"';
      i++;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === ',' && !quoted) {
      row.push('');
    } else if (char === '\n' && !quoted) {
      rows.push(['']);
    } else {
      row[row.length - 1] += char;
    }
  }

  return rows;
}

async function processRegistryRows(fields: string[]) {
  const processor = createProcessor({
    logger: { info: vi.fn(), debug: vi.fn(), warn: vi.fn(), error: vi.fn() } as any,
  });
  const { registryRecords } = await processor.processReports([buildReport(fields)]);

  // same as `writeRegistry` in `../src/writer`
  return parseCsv(joinIntoSingleMessage(registryRecords)).map(row =>
    Object.fromEntries(registryOrder.map((column, index) => [column, row[index]])),
  );
}

test('a reported field cannot inject a registry row for another target', async () => {
  const rows = await processRegistryRows([
    // Closes the coordinates column, completes the row, and starts a forged one. The remainder of
    // the genuine row then completes the forged row.
    `Query']",2022-02-03 12:43:23,2022-02-03 12:43:26,\\N,\\N\n` +
      `1000,"victim-target","forged-hash","forged-name","{ forged }","query","['Query`,
  ]);

  expect(rows.map(row => row.target)).toEqual(['attacker-target']);
});

test('quotes and backslashes in a reported field are escaped within the coordinates array', async () => {
  const rows = await processRegistryRows([`a'b"c\\d`]);

  expect(rows).toHaveLength(1);
  expect(rows[0].coordinates).toBe(`['a\\'b"c\\\\d']`);
});
