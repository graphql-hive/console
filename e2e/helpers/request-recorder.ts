import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

export type RecordedRequest = {
  path: string | undefined;
  origin: string | undefined;
  cookie: string | undefined;
};

/**
 * A server outside the app that records who a request claims to come from, the way a customer's
 * token endpoint sees it. Its CORS headers accept any origin, so nothing is blocked before it
 * arrives.
 */
export async function startRequestRecorder() {
  const requests: RecordedRequest[] = [];

  const server = createServer((request, response) => {
    const { origin, cookie } = request.headers;
    requests.push({ path: request.url, origin, cookie });
    response.setHeader('access-control-allow-origin', origin ?? '*');
    response.setHeader('access-control-allow-credentials', 'true');
    response.end('ok');
  });
  await new Promise<void>(resolve => server.listen(0, resolve));

  return {
    // `localhost` like the app, which makes it same-site: `SameSite=Lax` cookies are sent here.
    url: `http://localhost:${(server.address() as AddressInfo).port}`,
    requests,
    close: () =>
      new Promise<void>(resolve => {
        server.close(() => resolve());
        server.closeAllConnections();
      }),
  };
}
