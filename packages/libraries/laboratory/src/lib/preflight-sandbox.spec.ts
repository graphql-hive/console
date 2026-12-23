// @vitest-environment happy-dom
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
  createPreflightSandbox,
  PREFLIGHT_SANDBOX_BOOTSTRAP,
  PREFLIGHT_SANDBOX_START_TIMEOUT,
} from './preflight-sandbox';

const frames = () => Array.from(document.querySelectorAll('iframe'));

describe('createPreflightSandbox', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  // `allow-same-origin` would hand the script the viewer's session again.
  it('grants the frame nothing but scripts', () => {
    const sandbox = createPreflightSandbox('');

    expect(frames().map(frame => frame.getAttribute('sandbox'))).toEqual(['allow-scripts']);
    sandbox.terminate();
  });

  it('removes the frame, and the worker with it, on terminate', () => {
    createPreflightSandbox('').terminate();

    expect(frames()).toHaveLength(0);
  });

  it('reports a frame that never starts, as when a CSP blocks it', () => {
    const sandbox = createPreflightSandbox('');
    sandbox.onerror = vi.fn();

    vi.advanceTimersByTime(PREFLIGHT_SANDBOX_START_TIMEOUT);

    expect(sandbox.onerror).toHaveBeenCalledWith({
      message: expect.stringContaining('Content-Security-Policy'),
    });
    sandbox.terminate();
  });
});

// With a stale hash the browser blocks the bootstrap and no preflight script runs in production.
it('is allowed by the hash in the deployed CSP', () => {
  const policy = readFileSync(
    path.resolve(import.meta.dirname, '../../../../../deployment/services/cloudflare-security.ts'),
    'utf8',
  );
  const hash = createHash('sha256').update(PREFLIGHT_SANDBOX_BOOTSTRAP).digest('base64');

  expect(policy).toContain(`'sha256-${hash}'`);
});
