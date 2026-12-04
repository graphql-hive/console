import { useState } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Button } from '../button/button';
import {
  Menu,
  MenuCheckboxItem,
  MenuDivider,
  MenuGroup,
  MenuHeadAction,
  MenuInfo,
  MenuItem,
  MenuLink,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSectionHead,
  MenuSubmenu,
  MenuSwitchItem,
} from './menu';
import { MenuEmptyState, MenuFooter, MenuHint, MenuPanelHead, MenuSkeletonRow } from './menu-panel';
import * as foundations from '../foundations/foundations.css';
import * as preview from './menu.preview.css';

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

function SortMenu() {
  const [sort, setSort] = useState('newest');
  return (
    <Menu trigger={<Button icon="dots-three">View</Button>} defaultOpen>
      <MenuInfo subtitle="14 checks in the last day">Checks</MenuInfo>
      <MenuDivider />
      <MenuSubmenu icon="sort-ascending" label="Sort by">
        <MenuRadioGroup value={sort} onValueChange={setSort}>
          <MenuRadioItem value="newest">Newest first</MenuRadioItem>
          <MenuRadioItem value="oldest">Oldest first</MenuRadioItem>
          <MenuRadioItem value="failing">Failing first</MenuRadioItem>
        </MenuRadioGroup>
      </MenuSubmenu>
      <MenuSubmenu icon="funnel-simple" label="Filter">
        <MenuCheckboxItem defaultChecked>Breaking changes</MenuCheckboxItem>
        <MenuCheckboxItem>Dangerous changes</MenuCheckboxItem>
      </MenuSubmenu>
      <MenuSubmenu icon="upload-simple" label="Export" subtitle="Coming later" disabled>
        <MenuItem>CSV</MenuItem>
      </MenuSubmenu>
      <MenuDivider />
      <MenuItem icon="gear">Settings</MenuItem>
    </Menu>
  );
}

export const Submenus = createPreview(() => (
  <div className={foundations.page}>
    <SortMenu />
  </div>
));

export const PanelParts = createPreview(() => (
  <div className={foundations.page}>
    <div className={preview.panel}>
      <MenuPanelHead
        tag="the-guild"
        action={<Button iconOnly icon="dots-three" label="More" variant="ghost" size="sm" />}
      >
        Projects
      </MenuPanelHead>
      <div className={preview.body}>
        <MenuSectionHead>Loading</MenuSectionHead>
        <MenuSkeletonRow length="long" />
        <MenuSkeletonRow lines="two" />
        <MenuSkeletonRow length="short" />
        <MenuSectionHead>Empty</MenuSectionHead>
        <MenuEmptyState
          icon="cube"
          title="No projects yet"
          action={
            <Button variant="soft" size="sm">
              New project
            </Button>
          }
        >
          A project is one GraphQL API. Create one to get targets for production, staging and
          development.
        </MenuEmptyState>
        <MenuEmptyState icon="target" title="No targets yet" dimmed>
          Targets show up here once a project exists.
        </MenuEmptyState>
      </div>
      <MenuFooter end={<MenuHint keys={['esc']}>close</MenuHint>}>
        <MenuHint keys={['↑', '↓']}>move</MenuHint>
        <MenuHint keys={['↵']}>open</MenuHint>
      </MenuFooter>
    </div>
  </div>
));
