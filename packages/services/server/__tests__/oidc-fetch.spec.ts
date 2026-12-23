import dns from 'node:dns';
import { createServer, type RequestListener } from 'node:http';
import type { AddressInfo } from 'node:net';
import {
  createOIDCFetch,
  describeTokenErrorBody,
  describeUserInfoBody,
  isPrivateAddress,
  parseAllowedPrivateHosts,
} from '../src/oidc-fetch';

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

test.each([
  // eslint-disable-next-line eslint-js/no-restricted-syntax -- not an address to listen on
  '0.0.0.0',
  '10.1.2.3',
  '127.0.0.1',
  '169.254.169.254',
  '172.31.0.1',
  '192.168.1.1',
  '::',
  '::1',
  '::ffff:127.0.0.1',
  '64:ff9b::10.0.0.1',
  'fd00::1',
  'fe80::1%eth0',
])('%s is a private address', address => {
  expect(isPrivateAddress(address)).toBe(true);
});

test.each(['8.8.8.8', '172.32.0.1', '::ffff:8.8.8.8', '64:ff9b::8.8.8.8', '2606:4700::1111'])(
  '%s is a public address',
  address => {
    expect(isPrivateAddress(address)).toBe(false);
  },
);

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

test('parses the allowed private hosts', () => {
  expect(parseAllowedPrivateHosts('')).toEqual([]);
  expect(parseAllowedPrivateHosts('Keycloak.internal, 10.0.0.5,fd00::1,')).toEqual([
    'keycloak.internal',
    '10.0.0.5',
    'fd00::1',
  ]);
});

test.each(['http://keycloak', 'keycloak:8080', 'keycloak/path', '10.0.0.0/8'])(
  'rejects %s as an allowed private host',
  entry => {
    expect(() => parseAllowedPrivateHosts(entry)).toThrow('must be a hostname or IP address');
  },
);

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
