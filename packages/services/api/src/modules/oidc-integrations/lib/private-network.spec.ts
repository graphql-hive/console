import { isBlockedPrivateUrl, isPrivateAddress, parseAllowedPrivateHosts } from './private-network';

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

test.each([
  'http://127.0.0.1',
  'http://2130706433/token',
  'http://[::1]:8080/token',
  'http://[::ffff:127.0.0.1]/token',
  'https://10.0.0.5/token',
  'http://LOCALHOST:8080/token',
  'http://localhost./token',
  'http://idp.localhost/token',
])('blocks the url %s', url => {
  expect(isBlockedPrivateUrl(url, [])).toBe(true);
});

test.each([
  'https://idp.example.com/token',
  'https://8.8.8.8/token',
  'https://localhost.dev/token',
])('does not block the url %s', url => {
  expect(isBlockedPrivateUrl(url, [])).toBe(false);
});

test('does not block allowed private hosts', () => {
  const allowedPrivateHosts = parseAllowedPrivateHosts('localhost,10.0.0.5,::1');
  expect(isBlockedPrivateUrl('http://localhost:8080/token', allowedPrivateHosts)).toBe(false);
  expect(isBlockedPrivateUrl('http://10.0.0.5/token', allowedPrivateHosts)).toBe(false);
  expect(isBlockedPrivateUrl('http://[::1]/token', allowedPrivateHosts)).toBe(false);
  expect(isBlockedPrivateUrl('http://10.0.0.6/token', allowedPrivateHosts)).toBe(true);
});
