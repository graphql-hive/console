import '@graphql-hive/design-tokens/tokens.css';
import type { CSSProperties } from 'react';
import { flushSync } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { Lab } from '../components';
import { ApiaryProvider, type ApiaryDefaults } from '../state';

const mounted: { root: Root; host: HTMLElement }[] = [];

afterEach(() => {
  for (const { root, host } of mounted.splice(0)) {
    root.unmount();
    host.remove();
  }
});

const mount = (
  wrapper: { style?: CSSProperties; 'data-theme'?: 'dark' } = {},
  settings?: ApiaryDefaults['settings'],
) => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  flushSync(() =>
    root.render(
      <div {...wrapper}>
        <ApiaryProvider
          connection={{ headers: { 'x-client': 'docs' } }}
          defaults={{ query: 'query Hello {\n  hello\n}\n', settings }}
          setup={{ autoConnect: false }}
        >
          <div style={{ height: 600 }}>
            <Lab themes={settings !== undefined} />
          </div>
        </ApiaryProvider>
      </div>,
    ),
  );
  mounted.push({ root, host });
  return host;
};

const find = <T extends Element>(root: ParentNode, selector: string): T => {
  const element = root.querySelector<T>(selector);
  if (!element) {
    throw new Error(`Nothing matches ${selector}`);
  }
  return element;
};

const runButton = (host: HTMLElement) =>
  [...host.querySelectorAll('button')].find(button => button.textContent?.startsWith('Run'))!;

const TEXT = 'rgb(1, 2, 3)';
const FILL = 'rgb(4, 5, 6)';
const override = { '--hc-text-primary': TEXT, '--hc-fill-primary': FILL } as CSSProperties;

describe('Apiary colors', () => {
  it('follow a variable the host sets above it', () => {
    const host = mount({ style: override });

    expect(getComputedStyle(find(host, '[data-apiary]')).color).toBe(TEXT);
    expect(getComputedStyle(runButton(host)).backgroundColor).toBe(FILL);
  });

  // The editor's theme is chosen in JavaScript and shows as a class.
  it('follow data-theme on an ancestor in the editor', () => {
    const editor = (host: HTMLElement) => find(host, '.cm-editor').className;

    expect(editor(mount({ 'data-theme': 'dark' }))).not.toBe(editor(mount()));
  });

  // The only check that another theme's CSS loads and takes over the page.
  it('follow a theme other than Hive once Lab has loaded it', async () => {
    const canvas = () =>
      getComputedStyle(document.documentElement).getPropertyValue('--hc-bg-canvas');
    const theme = () => document.documentElement.getAttribute('data-theme');

    mount({}, { theme: 'hive', appearance: 'dark' });
    await expect.poll(theme).toBe('dark');
    const hive = canvas();
    for (const { root, host } of mounted.splice(0)) {
      root.unmount();
      host.remove();
    }

    mount({}, { theme: 'synthwave', appearance: 'dark' });
    await expect.poll(theme).toBe('synthwave-dark');
    expect(canvas()).not.toBe(hive);
  });

  // A dropdown is drawn at the end of the page, outside any wrapper, so a variable set on a
  // wrapper does not reach it. Every Apiary root carries data-apiary, dropdowns included.
  it('follow a variable set on [data-apiary] in a dropdown too', async () => {
    const rule = document.createElement('style');
    rule.textContent = `[data-apiary] { --hc-text-primary: ${TEXT}; }`;
    document.head.append(rule);
    const host = mount();

    try {
      await userEvent.click(find(host, '[role="group"][aria-label="Headers"] button'));
      const toggle = find(document, '[role="switch"]');

      expect(host.contains(toggle)).toBe(false);
      expect(getComputedStyle(toggle.closest('[data-apiary]')!).color).toBe(TEXT);
      expect(getComputedStyle(find(host, '[data-apiary]')).color).toBe(TEXT);
    } finally {
      rule.remove();
    }
  });
});
