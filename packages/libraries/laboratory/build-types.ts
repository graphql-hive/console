// Bundles the public type declarations into a single `index.d.ts` with TypeScript 7 (tsgo).
//
// tsgo's declaration emit API arrives in TypeScript 7.1, so this uses the 7.1 beta until the
// workspace `@typescript/native` catalog entry moves to 7.1 (then point `moduleUrl` at it).
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rolldown } from 'rolldown';
import { dts } from 'rolldown-plugin-dts';

const packageDir = fileURLToPath(new URL('.', import.meta.url));

export async function buildTypes({ outDir = 'dist' }: { outDir?: string } = {}): Promise<void> {
  const bundle = await rolldown({
    input: { index: resolve(packageDir, 'src/index.tsx') },
    // Only our own sources are bundled; every package import stays an import.
    external: id => !id.startsWith('.') && !id.startsWith('@/') && !id.startsWith('/'),
    plugins: [
      dts({
        tsconfig: resolve(packageDir, 'tsconfig.app.json'),
        generator: 'tsgo',
        tsgo: { moduleUrl: import.meta.resolve('@typescript/native-preview-7.1') },
        dtsOnly: true,
      }),
    ],
  });
  try {
    await bundle.write({ dir: resolve(packageDir, outDir), format: 'es' });
  } finally {
    await bundle.close();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await buildTypes();
}
