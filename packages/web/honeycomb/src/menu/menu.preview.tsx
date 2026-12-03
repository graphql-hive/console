import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Button } from '../button/button';
import {
  Menu,
  MenuCheckboxItem,
  MenuDivider,
  MenuGroup,
  MenuHeadAction,
  MenuItem,
  MenuLink,
  MenuSwitchItem,
} from './menu';
import * as foundations from '../foundations/foundations.css';

export const nav: NavPath = 'Floating/Menu';

const noop = () => {};

export const Playground = createPreview({
  controls: defineControls({
    side: { type: 'radio', options: ['top', 'right', 'bottom', 'left'], default: 'bottom' },
    align: { type: 'radio', options: ['start', 'center', 'end'], default: 'start' },
  }),
  render: values => (
    <div className={foundations.page}>
      <Menu
        trigger={<Button icon="dots-three">On-call</Button>}
        side={values.side}
        align={values.align}
        defaultOpen
      >
        <MenuGroup label="On-call">
          <MenuItem icon="textbox" shortcut={['R']}>
            Rename
          </MenuItem>
          <MenuItem subtitle="Coming later" disabled>
            Share with team
          </MenuItem>
        </MenuGroup>
        <MenuDivider />
        <MenuItem tone="danger" subtitle="Also removes its 3 pins" shortcut={['⌫']}>
          Delete group
        </MenuItem>
      </Menu>
    </div>
  ),
});

export const Rows = createPreview(() => (
  <div className={foundations.page}>
    <Menu trigger={<Button>Rows</Button>} defaultOpen>
      <MenuItem icon="house" current>
        Current page
      </MenuItem>
      <MenuItem icon="target" type="Target" status={{ tone: 'danger', label: 'Failing' }}>
        Status and type
      </MenuItem>
      <MenuItem icon="bell" badge="New" count={12}>
        Badge and count
      </MenuItem>
      <MenuItem icon="sort-ascending" selected>
        Selected option
      </MenuItem>
      <MenuItem icon="docs" trailingIcon="arrow-up-right" href="https://the-guild.dev/graphql/hive">
        Link that leaves Hive
      </MenuItem>
      <MenuItem icon="graph" indent unseen subtitle="Indented, with a second line">
        Unseen
      </MenuItem>
      <MenuItem
        icon="cube"
        type="Project"
        closeOnClick={false}
        actions={[
          { icon: 'house', label: 'Set as home', onClick: noop },
          { icon: 'push-pin', label: 'Pin', onClick: noop },
        ]}
      >
        Hover for actions
      </MenuItem>
      <MenuDivider />
      <MenuCheckboxItem defaultChecked>Breaking changes</MenuCheckboxItem>
      <MenuCheckboxItem>Dangerous changes</MenuCheckboxItem>
      <MenuSwitchItem defaultChecked>Compact rows</MenuSwitchItem>
      <MenuDivider />
      <MenuItem icon="sign-out" tone="danger">
        Danger
      </MenuItem>
      <MenuItem icon="prohibit" disabled>
        Disabled
      </MenuItem>
    </Menu>
  </div>
));

export const Groups = createPreview(() => (
  <div className={foundations.page}>
    <Menu trigger={<Button>Groups</Button>} defaultOpen>
      <MenuGroup label="Right now" tone="highlight">
        <MenuItem icon="pulse" subtitle="2 minutes ago">
          Schema check failed
        </MenuItem>
        <MenuItem icon="rocket-launch" subtitle="14 minutes ago">
          Schema published
        </MenuItem>
      </MenuGroup>
      <MenuGroup
        label="Pinned"
        count={2}
        rule
        action={<MenuHeadAction icon="plus" label="New pin group" />}
      >
        <MenuItem icon="target">production</MenuItem>
        <MenuItem icon="target">staging</MenuItem>
      </MenuGroup>
      <MenuDivider />
      <MenuLink href="#all">All activity</MenuLink>
    </Menu>
  </div>
));
