import { execFile } from 'node:child_process';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { parseAst } from 'rolldown/parseAst';
import { buildTypes } from './build-types.ts';

const packageDir = dirname(fileURLToPath(import.meta.url));
// The TypeScript 7 compiler the workspace typechecks with.
const tsc = join(packageDir, '../../../node_modules/@typescript/native/bin/tsc');

// Inside the package, so the emitted imports (react, graphql, ...) resolve like they do for a consumer.
let outDir: string;
let declarations: string;

beforeAll(async () => {
  outDir = await mkdtemp(join(packageDir, 'node_modules/.tmp-build-types-'));
  await buildTypes({ outDir });
  declarations = await readFile(join(outDir, 'index.d.ts'), 'utf-8');
}, 120_000);

afterAll(async () => {
  if (outDir) {
    await rm(outDir, { recursive: true, force: true });
  }
});

function parseDeclarations() {
  return parseAst(declarations, { lang: 'ts' }, 'index.d.ts').body;
}

describe('buildTypes', () => {
  it('emits a single declaration file that package.json points at', async () => {
    const pkg = JSON.parse(await readFile(join(packageDir, 'package.json'), 'utf-8'));

    expect(await readdir(outDir)).toEqual(['index.d.ts']);
    expect(pkg.types).toBe('./dist/index.d.ts');
    expect(pkg.exports['.'].types).toBe('./dist/index.d.ts');
  });

  // Our own modules (and the `@/` alias) must be inlined. A leftover import of one would point at
  // a file that is not published.
  it('only imports packages, never our own source files', () => {
    const sources = parseDeclarations().flatMap(node =>
      (node.type === 'ImportDeclaration' ||
        node.type === 'ExportAllDeclaration' ||
        node.type === 'ExportNamedDeclaration') &&
      node.source
        ? [node.source.value]
        : [],
    );

    expect(sources.length).toBeGreaterThan(0);
    expect(sources.filter(source => /^(\.|\/|@\/)/.test(source))).toEqual([]);
  });

  // The public API. A change here means a consumer loses (or gains) an import, so it has to be
  // deliberate: update the snapshot only when the API is meant to change.
  it('exports the public API', () => {
    const names = parseDeclarations().flatMap(node => {
      if (node.type !== 'ExportNamedDeclaration') {
        return [];
      }
      const declaration = node.declaration;
      const ids = !declaration
        ? []
        : 'declarations' in declaration
          ? declaration.declarations.map(d => d.id)
          : 'id' in declaration && declaration.id
            ? [declaration.id]
            : [];
      const declared = ids.flatMap(id =>
        'name' in id && typeof id.name === 'string' ? [id.name] : [],
      );
      const specified = node.specifiers.map(s =>
        'name' in s.exported ? s.exported.name : s.exported.value,
      );
      return [...declared, ...specified];
    });

    expect(names.length).toBe(new Set(names).size);
    expect(names.sort()).toMatchSnapshot();
  });

  // Typechecks code a consumer would write. `@ts-expect-error` lines fail with TS2578 if the
  // types degrade to `any`, so this also proves the declarations carry real types.
  it('typechecks a consumer with TypeScript 7', async () => {
    await writeFile(
      join(outDir, 'consumer.tsx'),
      `
import { Laboratory, renderLaboratory, useEnv, type LaboratoryCollection, type LaboratoryProps } from './index';

export const lab = <Laboratory defaultEndpoint="https://example.com/graphql" />;

export function render(el: HTMLElement, props: LaboratoryProps) {
  renderLaboratory(el, props);
}

export const collections: LaboratoryCollection[] = [];
export type Env = ReturnType<typeof useEnv>;

// @ts-expect-error the endpoint is a string
export const wrongEndpoint = <Laboratory defaultEndpoint={123} />;

// @ts-expect-error renderLaboratory needs props
renderLaboratory(document.body);
`,
    );
    await writeFile(
      join(outDir, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          strict: true,
          noEmit: true,
          target: 'ES2022',
          lib: ['ES2022', 'DOM', 'DOM.Iterable'],
          module: 'ESNext',
          moduleResolution: 'bundler',
          jsx: 'react-jsx',
          types: [],
          // Checks index.d.ts itself too, not only how the consumer uses it.
          skipLibCheck: false,
        },
        files: ['consumer.tsx', 'index.d.ts'],
      }),
    );

    const result = await promisify(execFile)(tsc, ['-p', join(outDir, 'tsconfig.json')]).then(
      () => ({ ok: true, output: '' }),
      (error: { stdout: string; stderr: string }) => ({
        ok: false,
        output: error.stdout + error.stderr,
      }),
    );

    expect(result.output).toBe('');
    expect(result.ok).toBe(true);
  }, 60_000);
});
