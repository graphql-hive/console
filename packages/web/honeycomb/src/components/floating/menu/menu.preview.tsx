import { useState } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  Button,
  Input,
  Menu,
  MenuFooter,
  MenuSectionHead,
  Select,
} from '@graphql-hive/honeycomb-primitives';
import { MenuEmptyState, MenuPanelHead, MenuSkeletonRow } from './menu-panel';
import { foundationsStyles } from '../../../foundations/foundations.css';
import { menuPreviewStyles } from './menu.preview.css';

export const nav: NavPath = 'Floating/Menu';

const noop = () => {};

export const Playground = createPreview({
  controls: defineControls({
    side: { type: 'radio', options: ['top', 'right', 'bottom', 'left'], default: 'bottom' },
    align: { type: 'radio', options: ['start', 'center', 'end'], default: 'start' },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <Menu
        trigger={<Button icon="dots-three">On-call</Button>}
        side={values.side}
        align={values.align}
        defaultOpen
        items={[
          {
            type: 'group',
            label: 'On-call',
            items: [
              { label: 'Rename', icon: 'textbox', shortcut: ['R'] },
              { label: 'Share with team', subtitle: 'Coming later', disabled: true },
            ],
          },
          { type: 'divider' },
          {
            label: 'Delete group',
            tone: 'danger',
            subtitle: 'Also removes its 3 pins',
            shortcut: ['⌫'],
          },
        ]}
      />
    </div>
  ),
});

export const Rows = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Menu
      trigger={<Button>Rows</Button>}
      defaultOpen
      items={[
        { label: 'Current page', icon: 'house', current: true },
        {
          label: 'Status and type',
          icon: 'target',
          typeLabel: 'Target',
          status: { tone: 'danger', label: 'Failing' },
        },
        { label: 'Badge and count', icon: 'bell', badge: 'New', count: 12 },
        { label: 'Selected option', icon: 'sort-ascending', selected: true },
        {
          label: 'Link that leaves Hive',
          icon: 'docs',
          trailingIcon: 'arrow-up-right',
          href: 'https://the-guild.dev/graphql/hive',
        },
        {
          label: 'Unseen',
          icon: 'graph',
          indent: true,
          unseen: true,
          subtitle: 'Indented, with a second line',
        },
        {
          label: 'Hover for actions',
          icon: 'cube',
          typeLabel: 'Project',
          closeOnClick: false,
          actions: [
            { icon: 'house', label: 'Set as home', onClick: noop },
            { icon: 'push-pin', label: 'Pin', onClick: noop },
          ],
        },
        { type: 'divider' },
        { type: 'checkbox', label: 'Breaking changes', defaultChecked: true },
        { type: 'checkbox', label: 'Dangerous changes' },
        { type: 'switch', label: 'Compact rows', defaultChecked: true },
        { type: 'divider' },
        { label: 'Danger', icon: 'sign-out', tone: 'danger' },
        { label: 'Disabled', icon: 'prohibit', disabled: true },
      ]}
    />
  </div>
));

export const Groups = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Menu
      trigger={<Button>Groups</Button>}
      defaultOpen
      items={[
        {
          type: 'group',
          label: 'Right now',
          tone: 'highlight',
          items: [
            { label: 'Schema check failed', icon: 'pulse', subtitle: '2 minutes ago' },
            { label: 'Schema published', icon: 'rocket-launch', subtitle: '14 minutes ago' },
          ],
        },
        {
          type: 'group',
          label: 'Pinned',
          count: 2,
          rule: true,
          meta: 'personal',
          action: { icon: 'plus', label: 'New pin group' },
          items: [
            { label: 'production', icon: 'target' },
            { label: 'staging', icon: 'target' },
          ],
        },
        { type: 'divider' },
        { type: 'link', label: 'All activity', href: '#all' },
      ]}
    />
  </div>
));

type Sort = 'newest' | 'oldest' | 'failing';

function SortMenu() {
  const [sort, setSort] = useState<Sort>('newest');
  return (
    <Menu
      trigger={<Button icon="dots-three">View</Button>}
      defaultOpen
      items={[
        { type: 'info', label: 'Checks', subtitle: '14 checks in the last day' },
        { type: 'divider' },
        {
          type: 'submenu',
          label: 'Sort by',
          icon: 'sort-ascending',
          items: [
            {
              type: 'radio',
              value: sort,
              onValueChange: (next: Sort) => setSort(next),
              options: [
                { value: 'newest', label: 'Newest first' },
                { value: 'oldest', label: 'Oldest first' },
                { value: 'failing', label: 'Failing first' },
              ],
            },
          ],
        },
        {
          type: 'submenu',
          label: 'Filter',
          icon: 'funnel-simple',
          items: [
            { type: 'checkbox', label: 'Breaking changes', defaultChecked: true },
            { type: 'checkbox', label: 'Dangerous changes' },
          ],
        },
        {
          type: 'submenu',
          label: 'Export',
          icon: 'upload-simple',
          subtitle: 'Coming later',
          disabled: true,
          items: [{ label: 'CSV' }],
        },
        { type: 'divider' },
        { label: 'Settings', icon: 'gear' },
      ]}
    />
  );
}

function PanelMenu() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('productPage');
  const [collection, setCollection] = useState('storefront');
  return (
    <Menu
      open={open}
      onOpenChange={setOpen}
      trigger={<Button iconOnly variant="ghost" size="sm" icon="dots-three" label="More" />}
      items={[
        {
          type: 'panel',
          label: 'Save to collection',
          content: (
            <div className={menuPreviewStyles.form}>
              <Input
                aria-label="Name"
                value={name}
                onChange={event => setName(event.currentTarget.value)}
              />
              <Select
                aria-label="Collection"
                value={collection}
                onValueChange={setCollection}
                options={[
                  { value: 'storefront', label: 'Storefront' },
                  { value: 'checkout', label: 'Checkout' },
                ]}
              />
              <Button variant="primary" size="sm" onClick={() => setOpen(false)}>
                Save
              </Button>
            </div>
          ),
        },
        { label: 'Copy as cURL' },
      ]}
    />
  );
}

// A row that opens a short form beside it. The menu stays open while the form has the focus.
export const Panel = createPreview(() => (
  <div className={foundationsStyles.page}>
    <PanelMenu />
  </div>
));

export const Submenus = createPreview(() => (
  <div className={foundationsStyles.page}>
    <SortMenu />
  </div>
));

export const PanelParts = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={menuPreviewStyles.panel}>
      <MenuPanelHead tag="the-guild" action={{ icon: 'dots-three', label: 'More' }}>
        Projects
      </MenuPanelHead>
      <div className={menuPreviewStyles.body}>
        <MenuSectionHead>Loading</MenuSectionHead>
        <MenuSkeletonRow length="long" />
        <MenuSkeletonRow lines="two" />
        <MenuSkeletonRow length="short" />
        <MenuSectionHead>Empty</MenuSectionHead>
        <MenuEmptyState
          icon="cube"
          title="No projects yet"
          action={{ label: 'New project', onClick: noop }}
        >
          A project is one GraphQL API. Create one to get targets for production, staging and
          development.
        </MenuEmptyState>
        <MenuEmptyState icon="target" title="No targets yet" dimmed>
          Targets show up here once a project exists.
        </MenuEmptyState>
      </div>
      <MenuFooter
        hints={[
          { keys: ['↑', '↓'], label: 'move' },
          { keys: ['↵'], label: 'open' },
        ]}
        endHint={{ keys: ['esc'], label: 'close' }}
      />
    </div>
  </div>
));

export const DenseFooter = createPreview({
  label: 'A dense footer, inside padding',
  render: () => (
    <div className={foundationsStyles.page}>
      <div className={menuPreviewStyles.panel}>
        <div className={menuPreviewStyles.body}>
          <MenuSectionHead>Variables</MenuSectionHead>
          <MenuFooter
            density="dense"
            hints={[{ keys: ['esc'], label: 'close' }]}
            endHint={{ keys: ['⌘', '↵'], label: 'run, stays open' }}
          />
        </div>
      </div>
    </div>
  ),
});
