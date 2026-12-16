import '@graphql-hive/design-tokens/tokens.css';
import type { ReactNode } from 'react';
import { flushSync } from 'react-dom';
import axe from 'axe-core';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { vars } from '@graphql-hive/design-tokens';
import { Lab, Runner, SdlDiff, SdlViewer } from '../components';
import { graphiqlTestSchema } from '../shared';
import { ApiaryProvider } from '../state';

const mounted: { root: Root; host: HTMLElement }[] = [];

afterEach(() => {
  for (const { root, host } of mounted.splice(0)) {
    root.unmount();
    host.remove();
  }
});

const provided = (children: ReactNode) => (
  <ApiaryProvider
    connection={{ schema: graphiqlTestSchema, headers: { 'x-client': 'docs' } }}
    defaults={{ query: 'query Test {\n  isTest\n}\n' }}
  >
    {children}
  </ApiaryProvider>
);

const lab = provided(
  <div style={{ height: 600 }}>
    <Lab />
  </div>,
);

const before = 'type Query {\n  a: Int\n}';
const after = 'type Query {\n  a: ID\n  b: String\n}';

const sdlViewer = <SdlViewer sdl={after} status="2 types" />;
const sdlDiff = <SdlDiff before={before} after={after} />;

const openHeaders = async (host: HTMLElement) => {
  await userEvent.click(host.querySelector('[role="group"][aria-label="Headers"] button')!);
};

// A fixed set that covers each surface. axe finds structure, names, contrast and target size;
// keyboard behavior, focus and announcements are in the specs beside each component.
const pages: [name: string, ui: ReactNode, open?: (host: HTMLElement) => Promise<void>][] = [
  ['Lab', lab],
  ['Lab with Headers open', lab, openHeaders],
  ['Runner', provided(<Runner />)],
  ['SdlViewer', sdlViewer],
  ['SdlDiff', sdlDiff],
];

// Open accessibility work: a rule here is off for every page, with the reason it is not fixed yet.
const exceptions: Record<string, string> = {
  'aria-required-children':
    'The document tab list holds close buttons and a rename field. It needs a decision on its structure.',
};

const rules = Object.fromEntries(Object.keys(exceptions).map(id => [id, { enabled: false }]));

describe.each(['light', 'dark'])('axe in %s', theme => {
  it.each(pages)('finds nothing wrong with %s', async (_name, ui, open) => {
    document.documentElement.dataset.theme = theme;
    // The page the components sit on, so contrast is measured against it.
    document.body.style.background = vars.bg.canvas;
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    flushSync(() => root.render(ui));
    mounted.push({ root, host });
    await open?.(host);

    // Base UI's focus guards are focusable and hidden from assistive technology on purpose.
    const page = { include: document.body, exclude: '[data-base-ui-focus-guard]' };
    const { violations } = await axe.run(page, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
      rules,
    });

    expect(
      violations.flatMap(violation =>
        violation.nodes.map(node => `${violation.id}: ${node.target.join(' ')}`),
      ),
    ).toEqual([]);
  });
});
