/**
 * Removes the `deploy-tmp` build output directories before a build.
 */
import { globSync, rmSync } from 'node:fs';

const dirs = [
  'deploy-tmp',
  ...globSync('packages/**/deploy-tmp', { exclude: ['**/node_modules'] }),
];

for (const dir of dirs) {
  rmSync(dir, { recursive: true, force: true });
}
