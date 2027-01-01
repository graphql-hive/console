import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, expect, it } from 'vitest';
import { createPreflightSandbox, PREFLIGHT_SANDBOX_BOOTSTRAP } from './preflight-sandbox';

afterEach(() => {
  document.body.innerHTML = '';
});

// `allow-same-origin` would hand the script the viewer's session again.
it('grants the frame nothing but scripts, and removes it on terminate', () => {
  const sandbox = createPreflightSandbox('');
  const frames = () => Array.from(document.querySelectorAll('iframe'));

  expect(frames().map(frame => frame.getAttribute('sandbox'))).toEqual(['allow-scripts']);
  sandbox.terminate();
  expect(frames()).toHaveLength(0);
});

// With a stale hash the browser blocks the bootstrap and no preflight script runs in production.
it('is allowed by the hash in the deployed CSP', () => {
  const policy = readFileSync(
    path.resolve(
      import.meta.dirname,
      '../../../../../../deployment/services/cloudflare-security.ts',
    ),
    'utf8',
  );
  const hash = createHash('sha256').update(PREFLIGHT_SANDBOX_BOOTSTRAP).digest('base64');

  expect(policy).toContain(`'sha256-${hash}'`);
});
