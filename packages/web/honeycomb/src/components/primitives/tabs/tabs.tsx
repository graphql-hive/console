import { cloneElement, type ReactElement, type ReactNode } from 'react';
import { Tabs as BaseTabs } from '@base-ui/react/tabs';
import { Icon, type IconName } from '../../foundations/icon/icon';
import { Count } from '../count/count';
import { segmentStyles } from '../segmented-control/segment.css';
import { tabsStyles } from './tabs.css';

export type TabEntry = {
  value: string;
  label: ReactNode;
  disabled?: boolean;
  /** A 16px icon before the label, in the label's color. */
  icon?: IconName;
  /** A number shown after the label. */
  count?: ReactNode;
  /** What the tab shows. Leave it out for a tab that is a route and goes to its own page. */
  content?: ReactNode;
  /** Makes the tab a link, for a tab that is a route. */
  href?: string;
  /** The element to render for a link tab, an `a` by default. Pass a router's link here. */
  render?: ReactElement<Record<string, unknown>>;
};

// The tab's label becomes the link's content.
const anchor = (href: string | undefined) =>
  // oxlint-disable-next-line jsx-a11y/anchor-has-content
  href === undefined ? undefined : <a href={href} />;

export type TabsProps = Omit<BaseTabs.Root.Props, 'className' | 'style' | 'render' | 'children'> & {
  /** The tabs, in order. Each carries its label and what it shows. */
  tabs: readonly TabEntry[];
  /** `underline` sits on a divider across the page; `track` is the segmented look. */
  variant?: 'underline' | 'track';
  /** Only the track has sizes: `sm` is for filters and rows of page controls. */
  size?: 'md' | 'sm';
  /** Names the set of tabs for assistive technology when no visible heading does. */
  'aria-label'?: string;
};

type TabsItemProps = TabEntry & { track: boolean; size: NonNullable<TabsProps['size']> };

function TabsItem({
  track,
  size,
  value,
  label,
  disabled,
  icon,
  count,
  href,
  render,
}: TabsItemProps): ReactElement {
  const link = render ? cloneElement(render, href === undefined ? {} : { href }) : anchor(href);
  return (
    <BaseTabs.Tab
      value={value}
      disabled={disabled}
      {...(link ? { render: link, nativeButton: false } : {})}
      className={track ? segmentStyles.segment({ size, iconOnly: false }) : tabsStyles.underlineTab}
    >
      {icon ? <Icon name={icon} /> : null}
      {label}
      {count === undefined ? null : <Count tone="accent">{count}</Count>}
    </BaseTabs.Tab>
  );
}

function TabsPanel({ value, content }: TabEntry): ReactElement | null {
  return content === undefined ? null : (
    <BaseTabs.Panel value={value} className={tabsStyles.panel}>
      {content}
    </BaseTabs.Panel>
  );
}

/** Switches which view is shown: a row of tabs, and under it what the picked tab shows. */
export function Tabs({
  tabs,
  variant = 'underline',
  size = 'md',
  'aria-label': label,
  ...rest
}: TabsProps): ReactElement {
  const track = variant === 'track';

  return (
    <BaseTabs.Root {...rest} className={tabsStyles.root}>
      <BaseTabs.List
        aria-label={label}
        className={track ? segmentStyles.track() : tabsStyles.underlineList}
      >
        {tabs.map(tab => (
          <TabsItem key={tab.value} track={track} size={size} {...tab} />
        ))}
        <BaseTabs.Indicator className={track ? segmentStyles.thumb : tabsStyles.underlineBar} />
      </BaseTabs.List>
      {tabs.map(tab => (
        <TabsPanel key={tab.value} {...tab} />
      ))}
    </BaseTabs.Root>
  );
}
