import { useState } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import type { MenuItems } from '@graphql-hive/honeycomb-primitives';
import { pageToolbarLabels, pinButtonLabels } from '../../../fixtures/labels';
import { usePins } from '../../../fixtures/pins';
import { PageToolbar, type PageToolbarProps } from './page-toolbar';
import { foundationsStyles } from '../../../foundations/foundations.css';
import { pageToolbarPreviewStyles } from './page-toolbar.preview.css';

export const nav: NavPath = 'Navigation/PageToolbar';

const page = 'page:insights';
const noop = () => {};

const steps: MenuItems = [
  { label: 'Request changes', onSelect: noop },
  { label: 'Back to draft', onSelect: noop },
  { label: 'Close proposal', tone: 'danger', onSelect: noop },
];

const actions: Record<
  string,
  Pick<PageToolbarProps, 'action' | 'secondaryAction' | 'menuAction'>
> = {
  none: {},
  action: { action: { label: 'New project', onClick: noop } },
  secondary: {
    action: { label: 'New project', onClick: noop },
    secondaryAction: { label: 'Edit layout', onClick: noop },
  },
  split: {
    action: {
      label: 'Approve',
      onClick: noop,
      split: { label: 'Other steps', items: steps },
    },
  },
  menu: { menuAction: { label: 'Change stage', items: steps } },
};

function Stage({ show, tools = true }: { show: keyof typeof actions; tools?: boolean }) {
  const pins = usePins('acme');
  return (
    <div className={`${foundationsStyles.page} ${pageToolbarPreviewStyles.stage}`}>
      <PageToolbar
        labels={pageToolbarLabels}
        pin={
          tools
            ? {
                labels: pinButtonLabels,
                pinned: pins.ids.includes(page),
                page: 'Insights',
                place: 'acme / production',
                groups: pins.groups,
                group: pins.groupOf(page),
                onPinnedChange: next => pins.setPinned(page, next),
                onGroupChange: group => pins.move(page, group),
                onCreateGroup: name => pins.createGroupWith(name, page),
              }
            : undefined
        }
        onCopyLink={tools ? noop : undefined}
        {...actions[show]}
      />
    </div>
  );
}

export const Playground = createPreview({
  controls: defineControls({
    action: {
      type: 'radio',
      options: ['none', 'action', 'secondary', 'split', 'menu'],
      default: 'none',
    },
    pinAndCopyLink: { type: 'boolean', default: true },
  }),
  render: values => <Stage show={values.action} tools={values.pinAndCopyLink} />,
});

export const WithActions = createPreview(() => <Stage show="secondary" />);

export const SplitAction = createPreview(() => <Stage show="split" />);

export const MenuAction = createPreview(() => <Stage show="menu" />);

function EditingStage() {
  const [editing, setEditing] = useState(false);
  return (
    <div className={`${foundationsStyles.page} ${pageToolbarPreviewStyles.stage}`}>
      <PageToolbar
        labels={pageToolbarLabels}
        onCopyLink={noop}
        action={{ label: 'New project', icon: 'plus', onClick: noop }}
        secondaryAction={{ label: 'Edit layout', onClick: () => setEditing(true) }}
        modeActions={
          editing
            ? [
                { label: 'Undo', disabled: true, onClick: noop },
                { label: 'Reset to default', onClick: noop },
                { label: 'Add block', variant: 'secondary', onClick: noop },
                { label: 'Done', variant: 'soft', onClick: () => setEditing(false) },
              ]
            : undefined
        }
      />
    </div>
  );
}

/** Edit layout swaps the page's actions for the mode's, and Done swaps them back. */
export const ModeActions = createPreview(() => <EditingStage />);
