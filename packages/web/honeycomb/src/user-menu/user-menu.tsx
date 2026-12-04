import type { ReactElement } from 'react';
import {
  Menu,
  MenuDivider,
  MenuInfo,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSubmenu,
} from '../menu/menu';

export type UserMenuTheme = 'light' | 'dark' | 'system';

export type UserMenuOrganization = {
  name: string;
  /** The organization the person is in now. */
  current?: boolean;
  onSelect: () => void;
};

export type UserMenuProps = {
  /** The element that opens the menu, the avatar in the header. It must take a ref and spread its props. */
  trigger: ReactElement<Record<string, unknown>>;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The gap between the trigger and the menu, in px. In the Header, `headerOffset.sm`. */
  sideOffset?: number;
  name: string;
  email: string;
  /** The organizations the person can switch to. Leave it out when the account cannot switch. */
  organizations?: readonly UserMenuOrganization[];
  onCreateOrganization?: () => void;
  /** Leave it out for an account that is managed elsewhere. */
  onProfileSettings?: () => void;
  theme: UserMenuTheme;
  onThemeChange: (theme: UserMenuTheme) => void;
  /** Where the rows that leave Hive go. */
  links: { meeting: string; documentation: string; status: string };
  /** Leave it out when there is no support desk. */
  onSupport?: () => void;
  /** Leave it out when the person cannot leave the organization. */
  onLeaveOrganization?: () => void;
  onLogOut: () => void;
};

/** The menu under the avatar at the end of the header. */
export function UserMenu({
  trigger,
  open,
  onOpenChange,
  sideOffset,
  name,
  email,
  organizations,
  onCreateOrganization,
  onProfileSettings,
  theme,
  onThemeChange,
  links,
  onSupport,
  onLeaveOrganization,
  onLogOut,
}: UserMenuProps): ReactElement {
  return (
    <Menu
      trigger={trigger}
      align="end"
      open={open}
      onOpenChange={onOpenChange}
      sideOffset={sideOffset}
      wide
    >
      <MenuInfo subtitle={email}>{name}</MenuInfo>
      <MenuDivider />
      {organizations ? (
        <MenuSubmenu icon="squares-four" label="Switch organization">
          {organizations.map(organization => (
            <MenuItem
              key={organization.name}
              selected={organization.current}
              onClick={organization.onSelect}
            >
              {organization.name}
            </MenuItem>
          ))}
          {onCreateOrganization ? (
            <>
              <MenuDivider />
              <MenuItem trailingIcon="plus" onClick={onCreateOrganization}>
                Create organization
              </MenuItem>
            </>
          ) : null}
        </MenuSubmenu>
      ) : null}
      <MenuItem icon="calendar-blank" trailingIcon="arrow-up-right" href={links.meeting}>
        Schedule a meeting
      </MenuItem>
      {onProfileSettings ? (
        <MenuItem icon="gear" onClick={onProfileSettings}>
          Profile settings
        </MenuItem>
      ) : null}
      <MenuDivider />
      <MenuSubmenu icon="sun" label="Theme">
        <MenuRadioGroup value={theme} onValueChange={onThemeChange}>
          <MenuRadioItem value="light" icon="sun">
            Light
          </MenuRadioItem>
          <MenuRadioItem value="dark" icon="moon">
            Dark
          </MenuRadioItem>
          <MenuRadioItem value="system" icon="devices">
            System
          </MenuRadioItem>
        </MenuRadioGroup>
      </MenuSubmenu>
      <MenuDivider />
      <MenuItem icon="docs" trailingIcon="arrow-up-right" href={links.documentation}>
        Documentation
      </MenuItem>
      {onSupport ? (
        <MenuItem icon="lifebuoy" onClick={onSupport}>
          Support
        </MenuItem>
      ) : null}
      <MenuItem icon="warning" trailingIcon="arrow-up-right" href={links.status}>
        Status page
      </MenuItem>
      <MenuDivider />
      {onLeaveOrganization ? (
        <MenuItem icon="user-minus" onClick={onLeaveOrganization}>
          Leave organization
        </MenuItem>
      ) : null}
      <MenuItem icon="sign-out" onClick={onLogOut}>
        Log out
      </MenuItem>
    </Menu>
  );
}
