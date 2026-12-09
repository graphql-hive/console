import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

/**
 * The resident set size of another process in bytes, or `null` if it is gone. Read from outside,
 * because a process busy in native code cannot report its own.
 */
export async function readProcessRssBytes(pid: number): Promise<number | null> {
  try {
    if (process.platform === 'linux') {
      const status = await readFile(`/proc/${pid}/status`, 'utf-8');
      const kb = /^VmRSS:\s+(\d+) kB$/m.exec(status)?.[1];
      return kb === undefined ? null : Number(kb) * 1024;
    }
    // macOS, for development.
    const { stdout } = await execFileAsync('ps', ['-o', 'rss=', '-p', String(pid)]);
    const kb = Number(stdout.trim());
    return stdout.trim() === '' || Number.isNaN(kb) ? null : kb * 1024;
  } catch {
    return null;
  }
}
