import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { usePins } from '../fixtures/pins';
import { MenuItem } from '../menu/menu';
import { PageToolbar, type PageToolbarProps } from './page-toolbar';
import * as foundations from '../foundations/foundations.css';
import * as preview from './page-toolbar.preview.css';

export const nav: NavPath = 'Navigation/PageToolbar';

const page = 'page:insights';
const noop = () => {};

const steps = (
  <>
    <MenuItem onClick={noop}>Request changes</MenuItem>
    <MenuItem onClick={noop}>Back to draft</MenuItem>
    <MenuItem tone="danger" onClick={noop}>
      Close proposal
    </MenuItem>
  </>
);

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
      split: { label: 'Other steps', menu: steps },
    },
  },
  menu: { menuAction: { label: 'Change stage', menu: steps } },
};

function Stage({ show, tools = true }: { show: keyof typeof actions; tools?: boolean }) {
  const pins = usePins('acme');
  return (
    <div className={`${foundations.page} ${preview.stage}`}>
      <PageToolbar
        pin={
          tools
            ? {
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
