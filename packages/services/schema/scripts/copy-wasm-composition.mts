/**
 * The service is bundled into dist/, and the Docker image only receives dist/. The WebAssembly
 * composition package loads its .wasm file relative to its own directory, so it cannot be bundled.
 * It is copied into dist/node_modules instead, where Node.js resolves it from the bundle at runtime.
 * WebAssembly runs on every platform, so unlike a native addon there are no platform packages.
 */
import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import * as path from 'node:path';
import * as url from 'node:url';

const packageName = '@graphql-hive/federation-composition-wasm';

const schemaDir = path.join(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const distNodeModules = path.join(schemaDir, 'dist', 'node_modules');

let packageDir: string;
try {
  packageDir = path.dirname(
    createRequire(path.join(schemaDir, 'package.json')).resolve(`${packageName}/package.json`),
  );
} catch {
  throw new Error(`${packageName} is not installed; run pnpm install.`);
}

await fs.rm(path.join(distNodeModules, '@graphql-hive'), { recursive: true, force: true });
const target = path.join(distNodeModules, packageName);
await fs.cp(packageDir, target, { recursive: true, dereference: true });
// The image runs the service as a non-root user, while the copied files keep their source mode.
execFileSync('chmod', ['-R', 'u=rwX,go=rX', target]);
console.log(`Copied ${packageName}`);
