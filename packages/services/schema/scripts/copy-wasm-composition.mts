/**
 * The service is bundled into dist/, and the Docker image only receives dist/. The WebAssembly
 * composition package loads its .wasm file and glue code from its own directory at runtime, which
 * a bundle cannot keep, so it is copied into dist/node_modules, where Node.js resolves it from the
 * bundle. Unlike a native addon it runs on every platform, so no platform packages are needed.
 */
import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import * as path from 'node:path';
import * as url from 'node:url';

const packageName = '@graphql-hive/federation-composition-wasm';

const schemaDir = path.join(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const distNodeModules = path.join(schemaDir, 'dist', 'node_modules');

const requireFromSchema = createRequire(path.join(schemaDir, 'package.json'));
let packageDir: string;
try {
  packageDir = path.dirname(requireFromSchema.resolve(`${packageName}/package.json`));
} catch {
  throw new Error(`${packageName} is not installed; run pnpm install.`);
}

await fs.rm(path.join(distNodeModules, '@graphql-hive'), { recursive: true, force: true });
const target = path.join(distNodeModules, packageName);
await fs.cp(packageDir, target, { recursive: true, dereference: true });
// The image runs the service as a non-root user, while the copied files keep their source mode,
// e.g. 0700 of a temporary directory.
execFileSync('chmod', ['-R', 'u=rwX,go=rX', target]);
console.log(`Copied ${packageName}`);
