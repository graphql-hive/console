import type { ReactElement } from 'react';
import { Menu, type MenuEntry } from '@graphql-hive/honeycomb-primitives';

export type UserMenuTheme = 'light' | 'dark' | 'system';

export type UserMenuOrganization = {
  name: string;
  /** The organization the person is in now. */
  current?: boolean;
  onSelect: () => void;
};

export type UserMenuLabels = {
  switchOrganization: string;
  createOrganization: string;
  scheduleMeeting: string;
  profileSettings: string;
  theme: string;
  themes: Record<UserMenuTheme, string>;
  documentation: string;
  support: string;
  statusPage: string;
  manageInstance: string;
  leaveOrganization: string;
  logOut: string;
};

export type UserMenuProps = {
  labels: UserMenuLabels;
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
  /** Leave it out unless the person is an instance admin. */
  onManageInstance?: () => void;
  /** Leave it out when the person cannot leave the organization. */
  onLeaveOrganization?: () => void;
  onLogOut: () => void;
};

/** The menu under the avatar at the end of the header. */
export function UserMenu({
  labels,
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
  onManageInstance,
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
      items={[
        { type: 'info', label: name, subtitle: email },
        { type: 'divider' },
        organizations && {
          type: 'submenu',
          icon: 'squares-four',
          label: labels.switchOrganization,
          items: [
            ...organizations.map(
              (organization): MenuEntry => ({
                label: organization.name,
                selected: organization.current,
                onSelect: organization.onSelect,
              }),
            ),
            onCreateOrganization && { type: 'divider' },
            onCreateOrganization && {
              label: labels.createOrganization,
              trailingIcon: 'plus',
              onSelect: onCreateOrganization,
            },
          ],
        },
        {
          label: labels.scheduleMeeting,
          icon: 'calendar-blank',
          trailingIcon: 'arrow-up-right',
          href: links.meeting,
        },
        onProfileSettings && {
          label: labels.profileSettings,
          icon: 'gear',
          onSelect: onProfileSettings,
        },
        { type: 'divider' },
        {
          type: 'submenu',
          icon: 'sun',
          label: labels.theme,
          items: [
            {
              type: 'radio',
              value: theme,
              onValueChange: (next: UserMenuTheme) => onThemeChange(next),
              options: [
                { value: 'light', label: labels.themes.light, icon: 'sun' },
                { value: 'dark', label: labels.themes.dark, icon: 'moon' },
                { value: 'system', label: labels.themes.system, icon: 'devices' },
              ],
            },
          ],
        },
        { type: 'divider' },
        {
          label: labels.documentation,
          icon: 'docs',
          trailingIcon: 'arrow-up-right',
          href: links.documentation,
        },
        onSupport && { label: labels.support, icon: 'lifebuoy', onSelect: onSupport },
        {
          label: labels.statusPage,
          icon: 'warning',
          trailingIcon: 'arrow-up-right',
          href: links.status,
        },
        onManageInstance && {
          label: labels.manageInstance,
          icon: 'chart-line-up',
          onSelect: onManageInstance,
        },
        { type: 'divider' },
        onLeaveOrganization && {
          label: labels.leaveOrganization,
          icon: 'user-minus',
          onSelect: onLeaveOrganization,
        },
        { label: labels.logOut, icon: 'sign-out', onSelect: onLogOut },
      ]}
    />
  );
}
