import * as cf from '@pulumi/cloudflare';
import * as pulumi from '@pulumi/pulumi';
import { Environment } from './environment';

const cfConfig = new pulumi.Config('cloudflareCustom');

function toExpressionList(items: string[]): string {
  return items.map(v => `"${v}"`).join(' ');
}

export function deployCloudFlareSecurityTransform(options: {
  environment: Environment;
  ignoredPaths: string[];
}) {
  const ignoredHosts = [`cdn.${options.environment.rootDns}`];
  const expression = `not http.request.uri.path in { ${toExpressionList(
    options.ignoredPaths,
  )} } and not http.host in { ${toExpressionList(ignoredHosts)} }`;

  const crispHost = 'client.crisp.chat';
  const stripeHost = 'js.stripe.com';
  const gtmHost = 'www.googletagmanager.com';
  const cspHosts = [
    crispHost,
    stripeHost,
    gtmHost,
    'settings.crisp.chat',
    '*.ingest.sentry.io',
    'wss://client.relay.crisp.chat',
    'https://storage.crisp.chat',
    'wss://stream.relay.crisp.chat',
    'www.google-analytics.com',
    '*.google-analytics.com',
  ].join(' ');

  const contentSecurityPolicy = `
  default-src 'self';
  frame-src ${stripeHost} https://game.crisp.chat https://{DYNAMIC_HOST_PLACEHOLDER};
  style-src 'self' 'unsafe-inline' ${crispHost};
  script-src 'self' 'unsafe-eval' {DYNAMIC_HOST_PLACEHOLDER} ${cspHosts};
  connect-src 'self' * {DYNAMIC_HOST_PLACEHOLDER} ${cspHosts};
  media-src ${crispHost};
  style-src-elem 'self' 'unsafe-inline' ${crispHost};
  font-src 'self' data: ${crispHost};
  img-src * 'self' data: https: https://image.crisp.chat https://storage.crisp.chat ${gtmHost} ${crispHost};
  worker-src 'self' blob:;
  frame-ancestors 'self';
  form-action 'self';
  base-uri 'self';
`;

  const mergedCsp = contentSecurityPolicy.replace(/\s{2,}/g, ' ').trim();
  const splitted = mergedCsp
    .split('{DYNAMIC_HOST_PLACEHOLDER}')
    .map(v => `"${v}"`)
    .flatMap((v, index, array) => (array.length - 1 !== index ? [v, 'http.host'] : [v]));
  const cspExpression = `concat(${splitted.join(', ')})`;

  return new cf.Ruleset('cloudflare-security-transform', {
    zoneId: cfConfig.require('zoneId'),
    description: 'Enforce security headers and CSP',
    name: `Security Transform (${options.environment.envName})`,
    kind: 'zone',
    phase: 'http_response_headers_transform',
    rules: [
      {
        expression,
        enabled: true,
        description: `Security Headers (${options.environment.envName})`,
        action: 'rewrite',
        actionParameters: {
          headers: [
            {
              operation: 'remove',
              name: 'X-Powered-By',
            },
            {
              operation: 'set',
              name: 'Expect-CT',
              value: 'max-age=86400, enforce',
            },
            {
              operation: 'set',
              name: 'Content-Security-Policy',
              expression: cspExpression,
            },
            {
              operation: 'set',
              name: 'X-DNS-Prefetch-Control',
              value: 'on',
            },
            {
              operation: 'set',
              name: 'Strict-Transport-Security',
              value: 'max-age=31536000; includeSubDomains; preload',
            },
            {
              operation: 'set',
              name: 'X-XSS-Protection',
              value: '1; mode=block',
            },
            {
              operation: 'set',
              name: 'X-Frame-Options',
              value: 'SAMEORIGIN',
            },
            {
              operation: 'set',
              name: 'Referrer-Policy',
              value: 'strict-origin-when-cross-origin',
            },
            {
              operation: 'set',
              name: 'X-Content-Type-Options',
              value: 'nosniff',
            },
            {
              operation: 'set',
              name: 'Permissions-Policy',
              value:
                'accelerometer=(),autoplay=(),camera=(),clipboard-read=(),cross-origin-isolated=(),display-capture=(),document-domain=(),encrypted-media=(),fullscreen=(),gamepad=(),geolocation=(),gyroscope=(),hid=(),magnetometer=(),microphone=(),midi=(),payment=(),picture-in-picture=(),publickey-credentials-get=(),screen-wake-lock=(),sync-xhr=(),usb=(),window-placement=(),xr-spatial-tracking=()',
            },
          ],
        },
      },
    ],
  });
}

/**
 * The legacy SDL endpoint (`/sdl/v1` on the app host) is only meant to be reached through the CDN
 * worker's SDL proxy, which rejects expired and malformed URLs and caches the responses at the edge.
 * Requests that do not come from a Worker of this zone are blocked before they reach the origin.
 *
 * Subrequests of a Worker to a host on its own zone either skip the WAF or carry
 * `cf.worker.upstream_zone`, so the worker passes in both cases.
 */
export function deployCloudFlareLegacySdlFirewall(options: {
  environment: Environment;
  /** The path prefix of the legacy SDL endpoint, routed to the API by Envoy. */
  pathPrefix: string;
}) {
  const zoneId = cfConfig.require('zoneId');
  const zone = cf.getZoneOutput({ zoneId });
  const pathPrefix = options.pathPrefix.toLowerCase();
  // Decoded and lower cased, so encoded or upper cased variants of the path are blocked too.
  // Envoy merges repeated slashes, so paths starting with `//` are blocked when they contain the prefix.
  const path = 'lower(url_decode(http.request.uri.path))';

  return new cf.Ruleset('cloudflare-legacy-sdl-firewall', {
    zoneId,
    description: 'Only the CDN worker may reach the legacy SDL endpoint',
    name: `Legacy SDL Firewall (${options.environment.envName})`,
    kind: 'zone',
    phase: 'http_request_firewall_custom',
    rules: [
      {
        action: 'block',
        enabled: true,
        description: `Block direct requests to the legacy SDL endpoint (${options.environment.envName})`,
        expression: pulumi.interpolate`http.host eq "${options.environment.appDns}" and (starts_with(${path}, "${pathPrefix}") or (starts_with(${path}, "//") and ${path} contains "${pathPrefix}")) and not cf.worker.upstream_zone eq "${zone.name}"`,
      },
    ],
  });
}
