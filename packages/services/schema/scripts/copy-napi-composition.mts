/**
 * The service is bundled into dist/, and the Docker image only receives dist/. The napi
 * composition addon is a native binary that cannot be bundled, so it is copied into
 * dist/node_modules, where Node.js resolves it from the bundle at runtime.
 *
 * The image is built for linux/amd64 and linux/arm64 from any host, so both Linux binaries are
 * copied, and the addon's loader picks the one of the running platform. pnpm only installs the
 * binary of the host, so a missing one is downloaded from the registry and checked against the
 * integrity in pnpm-lock.yaml.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import * as os from 'node:os';
import * as path from 'node:path';
import * as url from 'node:url';

const packageName = '@graphql-hive/federation-composition-napi';
/** The platforms of the Docker images. */
const imagePlatformPackages = [`${packageName}-linux-x64-gnu`, `${packageName}-linux-arm64-gnu`];

const schemaDir = path.join(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const repoRoot = path.join(schemaDir, '..', '..', '..');
const distNodeModules = path.join(schemaDir, 'dist', 'node_modules');
const registry = (process.env.npm_config_registry || 'https://registry.npmjs.org/').replace(
  /\/?$/,
  '/',
);

function resolvePackageDir(requireFrom: NodeJS.Require, name: string) {
  try {
    return path.dirname(requireFrom.resolve(`${name}/package.json`));
  } catch {
    return null;
  }
}

async function copyPackage(name: string, dir: string) {
  const target = path.join(distNodeModules, name);
  await fs.rm(target, { recursive: true, force: true });
  await fs.cp(dir, target, { recursive: true, dereference: true });
  // The image runs the service as a non-root user, while the copied files keep their source mode,
  // e.g. 0700 of a temporary directory.
  execFileSync('chmod', ['-R', 'u=rwX,go=rX', target]);
  return target;
}

async function lockfileIntegrity(name: string, version: string) {
  const lockfile = await fs.readFile(path.join(repoRoot, 'pnpm-lock.yaml'), 'utf-8');
  const entry = `\n  '${name}@${version}':\n    resolution: {integrity: `;
  const start = lockfile.indexOf(entry);
  if (start === -1) {
    throw new Error(`${name}@${version} is not in pnpm-lock.yaml; run pnpm install.`);
  }
  const from = start + entry.length;
  return lockfile.slice(from, lockfile.indexOf('}', from));
}

async function downloadPackage(name: string, version: string) {
  const integrity = await lockfileIntegrity(name, version);
  const [algorithm, expected] = integrity.split('-', 2);
  const tarballUrl = `${registry}${name}/-/${name.split('/')[1]}-${version}.tgz`;

  const response = await fetch(tarballUrl);
  if (!response.ok) {
    throw new Error(`Downloading ${tarballUrl} failed: ${response.status} ${response.statusText}`);
  }
  const tarball = Buffer.from(await response.arrayBuffer());
  const actual = createHash(algorithm).update(tarball).digest('base64');
  if (actual !== expected) {
    throw new Error(`Integrity mismatch for ${tarballUrl}: expected ${integrity}`);
  }

  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'napi-composition-'));
  execFileSync('tar', ['-xzf', '-', '-C', dir, '--strip-components=1'], { input: tarball });
  return dir;
}

const requireFromSchema = createRequire(path.join(schemaDir, 'package.json'));
const napiDir = resolvePackageDir(requireFromSchema, packageName);
if (!napiDir) {
  throw new Error(`${packageName} is not installed; run pnpm install.`);
}
const napiPackageJson = JSON.parse(await fs.readFile(path.join(napiDir, 'package.json'), 'utf-8'));

await fs.rm(path.join(distNodeModules, '@graphql-hive'), { recursive: true, force: true });
await copyPackage(packageName, napiDir);
console.log(`Copied ${packageName}`);

// The platform packages are optional dependencies of the addon, so resolve them from there.
const requireFromNapi = createRequire(path.join(napiDir, 'package.json'));
for (const name of imagePlatformPackages) {
  const version: string | undefined = napiPackageJson.optionalDependencies?.[name];
  if (!version) {
    throw new Error(`${packageName}@${napiPackageJson.version} has no ${name}.`);
  }

  const installedDir = resolvePackageDir(requireFromNapi, name);
  if (installedDir) {
    await copyPackage(name, installedDir);
    console.log(`Copied ${name} (installed)`);
    continue;
  }

  const downloadedDir = await downloadPackage(name, version);
  try {
    await copyPackage(name, downloadedDir);
  } finally {
    await fs.rm(downloadedDir, { recursive: true, force: true });
  }
  console.log(`Copied ${name} (downloaded)`);
}
