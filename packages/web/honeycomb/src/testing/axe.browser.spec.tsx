import axe from 'axe-core';
import type { ControlValues, Preview } from 'react-foundry';
import { vars } from '@graphql-hive/design-tokens';
import { Playground as Dashboard } from '../components/blocks/editing/dashboard/dashboard.preview';
import { Page as OperationsTable } from '../components/data/table/operations.preview';
import { Latency } from '../components/data/time-series/time-series.preview';
import { Kinds as FilterRow } from '../components/filters/filter-row/filter-row.preview';
import { WithAForm as SheetForm } from '../components/floating/sheet/sheet.preview';
import { Playground as SubscriptionForm } from '../components/forms/manage-subscription-form/manage-subscription-form.preview';
import { Playground as TagsField } from '../components/forms/tags-field/tags-field.preview';
import { Pinned as Navigator } from '../components/navigation/navigator/navigator.preview';
import { Organization as Sidebar } from '../components/navigation/sidebar/sidebar.preview';
import { Playground as Banner } from '../components/primitives/banner/banner.preview';
import { Document as Tabs } from '../components/primitives/tabs/tabs.preview';
import { MembersScreen } from '../screens/organization/membership/members.preview';
import { render } from './render';

// A preview with controls is drawn as it opens in foundry: every control on its default.
const defaults = (preview: Preview) =>
  Object.fromEntries(
    Object.entries(preview.controls ?? {}).map(([name, control]) => [
      name,
      'default' in control ? control.default : undefined,
    ]),
  ) as ControlValues;

// A fixed set that covers each kind of surface. axe finds structure, names, contrast and target
// size; keyboard behavior, focus and announcements are in the specs beside each component.
const pages: [name: string, preview: Preview][] = [
  ['a form', SubscriptionForm],
  ['a form in a sheet', SheetForm],
  ['a tags field', TagsField],
  ['a table', OperationsTable],
  ['a filter row', FilterRow],
  ['a chart', Latency],
  ['tabs', Tabs],
  ['a banner', Banner],
  ['the sidebar', Sidebar],
  ['the navigator', Navigator],
  ['a dashboard', Dashboard],
  ['a whole screen', MembersScreen],
];

// Open accessibility work: a rule here is off for every page, with the reason it is not fixed yet.
const exceptions: Record<string, string> = {
  'aria-required-children':
    'The document tab list holds close buttons and a rename field, and the pins menu holds group heads. Both need a decision on their structure.',
};

const rules = Object.fromEntries(Object.keys(exceptions).map(id => [id, { enabled: false }]));

describe.each(['light', 'dark'])('axe in %s', theme => {
  it.each(pages)('finds nothing wrong with %s', async (_name, Preview) => {
    document.documentElement.dataset.theme = theme;
    // The page the components sit on, so contrast is measured against it.
    document.body.style.background = vars.bg.canvas;
    render(<Preview controlValues={defaults(Preview)} />);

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
