import dns from 'node:dns';
import { createServer, type RequestListener } from 'node:http';
import type { AddressInfo } from 'node:net';
import { parseAllowedPrivateHosts } from '@hive/api/modules/oidc-integrations/lib/private-network';
import { createOIDCFetch, describeTokenErrorBody, describeUserInfoBody } from '../src/oidc-fetch';

async function startServer(handler: RequestListener) {
  const onRequest = vi.fn(handler);
  const server = createServer(onRequest);
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  return {
    onRequest,
    port: (server.address() as AddressInfo).port,
    async [Symbol.asyncDispose]() {
      server.closeAllConnections();
      await new Promise(resolve => server.close(resolve));
    },
  };
}

const get = { method: 'GET' as const, headers: {} };

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test.each(['localhost', '127.0.0.1', '2130706433', '[::ffff:127.0.0.1]', '[::1]'])(
  'blocks requests to %s',
  async host => {
    await using server = await startServer((_, res) => res.end('secret'));
    const oidcFetch = createOIDCFetch({ requestBroker: null, allowedPrivateHosts: [] });

    await expect(oidcFetch(`http://${host}:${server.port}/`, get)).rejects.toThrow(
      'points to a private network address',
    );
    expect(server.onRequest).not.toHaveBeenCalled();
  },
);

test('blocks a hostname when any of its addresses is private', async () => {
  await using server = await startServer((_, res) => res.end('secret'));
  vi.spyOn(dns, 'lookup').mockImplementation(((_host: string, _options: any, callback: any) => {
    callback(null, [
      { address: '8.8.8.8', family: 4 },
      { address: '127.0.0.1', family: 4 },
    ]);
  }) as any);
  const oidcFetch = createOIDCFetch({ requestBroker: null, allowedPrivateHosts: ['localhost'] });

  await expect(oidcFetch(`http://idp.example.com:${server.port}/`, get)).rejects.toThrow(
    "The host 'idp.example.com' points to a private network address",
  );
  expect(server.onRequest).not.toHaveBeenCalled();
});

test.each(['localhost', '127.0.0.1'])('allows the private host %s on any port', async host => {
  await using server = await startServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    res.end(JSON.stringify({ method: req.method, type: req.headers['content-type'], body }));
  });
  const oidcFetch = createOIDCFetch({
    requestBroker: null,
    allowedPrivateHosts: parseAllowedPrivateHosts(host),
  });

  const response = await oidcFetch(`http://${host}:${server.port}/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ code: 'a b' }),
  });

  expect(response.status).toBe(200);
  expect(JSON.parse(response.body)).toEqual({
    method: 'POST',
    type: 'application/x-www-form-urlencoded',
    body: 'code=a+b',
  });
});

test('does not follow redirects', async () => {
  await using server = await startServer((_, res) => {
    res.writeHead(302, { location: '/other' });
    res.end();
  });
  const oidcFetch = createOIDCFetch({ requestBroker: null, allowedPrivateHosts: ['127.0.0.1'] });

  await expect(oidcFetch(`http://127.0.0.1:${server.port}/`, get)).rejects.toThrow(
    'responded with a redirect (HTTP Status: 302)',
  );
  expect(server.onRequest).toHaveBeenCalledTimes(1);
});

test('times out when the response body does not complete', async () => {
  await using server = await startServer((_, res) => void res.write('partial'));
  const oidcFetch = createOIDCFetch({
    requestBroker: null,
    allowedPrivateHosts: ['127.0.0.1'],
    timeoutMs: 100,
  });

  await expect(oidcFetch(`http://127.0.0.1:${server.port}/`, get)).rejects.toThrow(
    'timed out after 100ms',
  );
});

test('limits the response size', async () => {
  await using server = await startServer((_, res) => res.end('x'.repeat(101)));
  const oidcFetch = createOIDCFetch({
    requestBroker: null,
    allowedPrivateHosts: ['127.0.0.1'],
    maxResponseBytes: 100,
  });

  await expect(oidcFetch(`http://127.0.0.1:${server.port}/`, get)).rejects.toThrow(
    'larger than 100 bytes',
  );
});

test('leaves the address check to the request broker when it is enabled', async () => {
  const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response('{}'));
  vi.stubGlobal('fetch', fetchMock);
  const oidcFetch = createOIDCFetch({
    requestBroker: { endpoint: 'https://broker.example.com', signature: 'secret' },
    allowedPrivateHosts: [],
  });

  await expect(oidcFetch('http://host.docker.internal:1234/userinfo', get)).resolves.toEqual({
    status: 200,
    body: '{}',
  });
  expect(fetchMock.mock.calls[0][0]).toBe('https://broker.example.com');
});

test('times out requests sent through the request broker', async () => {
  await using broker = await startServer(() => {});
  const oidcFetch = createOIDCFetch({
    requestBroker: { endpoint: `http://127.0.0.1:${broker.port}/`, signature: 'secret' },
    allowedPrivateHosts: [],
    timeoutMs: 100,
  });

  await expect(oidcFetch('https://idp.example.com/userinfo', get)).rejects.toThrow(
    'timed out after 100ms',
  );
});

test('describes token errors without the remaining response body', () => {
  expect(
    describeTokenErrorBody(
      JSON.stringify({ error: 'invalid_client', error_description: 'Unknown', other: 'secret' }),
    ),
  ).toBe("error: 'invalid_client', error_description: 'Unknown'");
  expect(describeTokenErrorBody('secret')).not.toContain('secret');
  expect(describeTokenErrorBody('{"error":{"value":"secret"}}')).not.toContain('secret');
});

test('describes user info responses without their values', () => {
  expect(describeUserInfoBody('{"sub":"secret","email":null}')).toBe(
    "Received properties: 'sub', 'email'",
  );
  expect(describeUserInfoBody('secret')).toBe('The response body is not a JSON object');
  expect(describeUserInfoBody('["secret"]')).toBe('The response body is not a JSON object');
});
