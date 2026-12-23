import { BlockList, isIP, isIPv6 } from 'node:net';

const PRIVATE_IPV4_SUBNETS: ReadonlyArray<[address: string, prefix: number]> = [
  // eslint-disable-next-line eslint-js/no-restricted-syntax -- not an address to listen on
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
];

const PRIVATE_IPV6_SUBNETS: ReadonlyArray<[address: string, prefix: number]> = [
  ['::', 128],
  ['::1', 128],
  ['64:ff9b:1::', 48],
  ['2002::', 16],
  ['fc00::', 7],
  ['fe80::', 10],
  ['fec0::', 10],
  ['ff00::', 8],
];

const privateAddresses = new BlockList();
for (const [address, prefix] of PRIVATE_IPV4_SUBNETS) {
  // This also matches IPv4-mapped IPv6 addresses (`::ffff:127.0.0.1`).
  privateAddresses.addSubnet(address, prefix, 'ipv4');
  // NAT64 embeds the IPv4 address. Public ones must stay reachable from IPv6-only networks.
  privateAddresses.addSubnet(`64:ff9b::${address}`, 96 + prefix, 'ipv6');
}
for (const [address, prefix] of PRIVATE_IPV6_SUBNETS) {
  privateAddresses.addSubnet(address, prefix, 'ipv6');
}

export function isPrivateAddress(address: string): boolean {
  // The resolver can append a zone to link-local addresses (`fe80::1%eth0`).
  const [ip] = address.split('%');
  return privateAddresses.check(ip, isIPv6(ip) ? 'ipv6' : 'ipv4');
}

export function normalizeHostname(hostname: string): string {
  return hostname
    .toLowerCase()
    .replace(/^\[(.*)\]$/, '$1')
    .replace(/\.$/, '');
}

/** Parses a comma-separated list of hostnames and IP addresses. Throws on anything else. */
export function parseAllowedPrivateHosts(input: string): string[] {
  return input
    .split(',')
    .map(entry => entry.trim())
    .filter(entry => entry !== '')
    .map(entry => {
      const url = URL.parse(`http://${isIPv6(entry) ? `[${entry}]` : entry}`);
      if (!url || url.href !== `http://${url.hostname}/`) {
        throw new Error(`'${entry}' must be a hostname or IP address without protocol and port.`);
      }
      return normalizeHostname(url.hostname);
    });
}

/**
 * Whether the host of a URL is a private IP address or `localhost`, and not explicitly allowed.
 *
 * This is early feedback for whoever configures the URL and not a security boundary. Hostnames are
 * not resolved, as their DNS records can change. The addresses must be checked when connecting.
 */
export function isBlockedPrivateUrl(url: string, allowedPrivateHosts: readonly string[]): boolean {
  const parsed = URL.parse(url);
  if (!parsed) {
    return false;
  }
  const host = normalizeHostname(parsed.hostname);
  if (allowedPrivateHosts.includes(host)) {
    return false;
  }
  return isIP(host) ? isPrivateAddress(host) : host === 'localhost' || host.endsWith('.localhost');
}
