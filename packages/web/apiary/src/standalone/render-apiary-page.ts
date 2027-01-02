import { readFileSync } from 'node:fs';
import type { GraphiQLOptions } from 'graphql-yoga';
import type { RenderApiaryOptions } from './provider-config';

/** What a server passes for its page: yoga's GraphiQL options, and Lab's own. */
export type RenderApiaryPageOptions = GraphiQLOptions &
  Pick<
    RenderApiaryOptions,
    'defaultCollections' | 'requirePreflightApproval' | 'shareHeaders' | 'subscriptionsEndpoint'
  >;

const protocols = {
  SSE: 'sse',
  GRAPHQL_SSE: 'graphql-sse',
  WS: 'ws',
  LEGACY_WS: 'legacy-ws',
} as const;

/**
 * The GraphiQL options Lab has a use for, as its own. The rest are left out on purpose:
 * `defaultQuery` (Lab opens empty), `method`, the header options, `logo` and `favicon`.
 */
export const toRenderOptions = (opts: RenderApiaryPageOptions = {}): RenderApiaryOptions => {
  const options: RenderApiaryOptions = {};
  if (opts.endpoint) options.endpoint = opts.endpoint;
  if (opts.subscriptionsEndpoint) options.subscriptionsEndpoint = opts.subscriptionsEndpoint;

  const settings: NonNullable<RenderApiaryOptions['settings']> = {};
  if (opts.credentials) settings.credentials = opts.credentials;
  if (opts.useGETForQueries !== undefined) settings.useGetForQueries = opts.useGETForQueries;
  // Rounded up, because 0 seconds means no limit.
  if (opts.timeout) settings.timeoutSeconds = Math.ceil(opts.timeout / 1000);
  if (opts.subscriptionsProtocol) {
    settings.subscriptionProtocol = protocols[opts.subscriptionsProtocol];
  }
  if (Object.keys(settings).length) options.settings = settings;

  if (opts.defaultCollections) options.defaultCollections = opts.defaultCollections;
  if (opts.requirePreflightApproval !== undefined) {
    options.requirePreflightApproval = opts.requirePreflightApproval;
  }
  if (opts.shareHeaders !== undefined) options.shareHeaders = opts.shareHeaders;
  return options;
};

const text = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
const svgUrl = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

type PageParts = {
  js: string;
  css: string;
  /** The icon sprite, put in the page so `<use href="#name">` finds each icon. */
  sprite: string;
  favicons: { light: string; dark: string };
  title: string;
  options: RenderApiaryOptions;
};

/**
 * The page as one HTML string. Joined piece by piece: a replace would read `$&` in minified code
 * as a pattern.
 */
export const buildPage = ({ js, css, sprite, favicons, title, options }: PageParts) =>
  [
    '<!doctype html><html lang="en"><head><meta charset="utf-8" />',
    '<meta name="viewport" content="width=device-width, initial-scale=1" />',
    `<title>${text(title)}</title>`,
    `<link rel="icon" type="image/svg+xml" media="(prefers-color-scheme: light)" href="${svgUrl(favicons.light)}" />`,
    `<link rel="icon" type="image/svg+xml" media="(prefers-color-scheme: dark)" href="${svgUrl(favicons.dark)}" />`,
    '<style>',
    css.replace(/<\/style/gi, '<\\/style'),
    '</style></head><body>',
    '<div aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden">',
    sprite,
    '</div><div id="root"></div><script>',
    // Valid inside a string, a template and a regex alike, where the text can sit in minified code.
    js.replace(/<(?=\/?script|!--)/gi, '\\x3C'),
    '</script><script>Apiary.renderApiary(document.getElementById("root"),',
    JSON.stringify(options).replaceAll('<', '\\u003c'),
    ');</script></body></html>',
  ].join('');

const read = (path: string) => {
  try {
    return readFileSync(new URL(path, import.meta.url), 'utf8');
  } catch (error) {
    throw new Error(
      `Apiary's standalone bundle is not built: run "pnpm --filter @graphql-hive/apiary build:standalone"`,
      { cause: error },
    );
  }
};

/** Lab as a page, for `renderGraphiQL` in yoga and the servers built on it. */
export const renderApiaryPage = (opts?: RenderApiaryPageOptions) =>
  buildPage({
    js: read('../../dist/standalone/apiary.js'),
    css: read('../../dist/standalone/apiary.css'),
    sprite: read('../../dist/standalone/icons.svg'),
    favicons: {
      light: read('../../../app/public/just-logo-black.svg'),
      dark: read('../../../app/public/just-logo.svg'),
    },
    title: opts?.title || 'Hive Laboratory',
    options: toRenderOptions(opts),
  });
