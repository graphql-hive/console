import { describe, expect, it } from 'vitest';
import { buildPage, toRenderOptions } from './render-apiary-page';

const favicons = { light: '<svg/>', dark: '<svg/>' };

describe('toRenderOptions', () => {
  it('keeps the GraphiQL options Lab has a use for and leaves out the rest', () => {
    const defaultCollections = [{ id: 'c', name: 'Config', operations: [] }];

    // What Hive Gateway passes, with each option Lab maps set.
    expect(
      toRenderOptions({
        title: 'Hive Gateway',
        logo: '<svg/>',
        favicon: '/favicon.ico',
        defaultQuery: '# Welcome to GraphiQL',
        headers: '{"a":"1"}',
        additionalHeaders: { b: '2' },
        method: 'GET',
        endpoint: '/graphql',
        credentials: 'include',
        useGETForQueries: true,
        timeout: 1,
        subscriptionsProtocol: 'GRAPHQL_SSE',
        defaultCollections,
        requirePreflightApproval: true,
      }),
    ).toEqual({
      endpoint: '/graphql',
      settings: {
        credentials: 'include',
        useGetForQueries: true,
        timeoutSeconds: 1,
        subscriptionProtocol: 'graphql-sse',
      },
      defaultCollections,
      requirePreflightApproval: true,
    });

    expect(toRenderOptions({ title: 'Hive Gateway', defaultQuery: '# Welcome' })).toEqual({});
    expect(toRenderOptions({ timeout: 2500 }).settings).toEqual({ timeoutSeconds: 3 });
  });
});

describe('buildPage', () => {
  it('keeps text that would end a script, a style or the title from doing so', () => {
    const js = 'var a = "</script><!--", b = /<\\/script>/, c = `<SCRIPT>`, d = "$&"; window.ok = a;';
    const page = buildPage({
      js,
      css: 'a::after { content: "</style>" }',
      sprite: '<svg><symbol id="link" /></svg>',
      favicons,
      title: 'A & B </title><script>alert(1)</script>',
      options: { endpoint: '</script><script>alert(2)</script>' },
    });

    expect(page.match(/<script/gi)).toHaveLength(2);
    expect(page.match(/<\/script/gi)).toHaveLength(2);
    expect(page.match(/<\/style/gi)).toHaveLength(1);
    expect(page).not.toContain('<!--');
    expect(page).toContain('<title>A &amp; B &lt;/title>&lt;script>alert(1)&lt;/script></title>');
    expect(page).toContain('<symbol id="link" />');

    const [, script = '', call = ''] = page.split(/<script>/);
    const escaped = script.slice(0, script.indexOf('</script>'));
    const scope: { ok?: string } = {};
    new Function('window', escaped)(scope);
    expect(scope.ok).toBe('</script><!--');
    expect(escaped).toContain('"$&"');

    const options = call.slice(call.indexOf(',') + 1, call.indexOf(');</script>'));
    expect(JSON.parse(options)).toEqual({ endpoint: '</script><script>alert(2)</script>' });
  });
});
