import { cloneElement, createContext, useContext, type ReactElement, type ReactNode } from 'react';
import { Tabs as BaseTabs } from '@base-ui/react/tabs';
import { Count } from '../count/count';
import { Icon, type IconName } from '../icon/icon';
import * as segments from '../segmented-control/segment.css';
import * as styles from './tabs.css';

type Look = { variant: 'underline' | 'track'; size: 'md' | 'sm' };

const LookContext = createContext<Look>({ variant: 'underline', size: 'md' });

export type TabEntry = Omit<TabProps, 'children'> & {
  label: ReactNode;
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

export type TabsProps = Omit<BaseTabs.Root.Props, 'className' | 'style' | 'render' | 'children'> &
  Pick<TabListProps, 'variant' | 'size' | 'aria-label'> & {
    /** The tabs, in order. Each carries its label and what it shows. */
    tabs?: readonly TabEntry[];
    /** A TabList and TabPanels as elements. `tabs` replaces this. */
    children?: ReactNode;
  };

/** Switches which view is shown: a row of tabs, and under it what the picked tab shows. */
export function Tabs({
  tabs,
  variant,
  size,
  'aria-label': label,
  children,
  ...rest
}: TabsProps): ReactElement {
  if (!tabs) {
    return (
      <BaseTabs.Root aria-label={label} {...rest}>
        {children}
      </BaseTabs.Root>
    );
  }

  return (
    <BaseTabs.Root {...rest} className={styles.root}>
      <TabList variant={variant} size={size} aria-label={label}>
        {tabs.map(({ label: title, content: _, href, render, ...tab }) => (
          <Tab
            key={tab.value}
            {...tab}
            link={render ? cloneElement(render, href === undefined ? {} : { href }) : anchor(href)}
          >
            {title}
          </Tab>
        ))}
      </TabList>
      {tabs.map(tab =>
        tab.content === undefined ? null : (
          <TabPanel key={tab.value} value={tab.value}>
            {tab.content}
          </TabPanel>
        ),
      )}
    </BaseTabs.Root>
  );
}

export type TabListProps = {
  /** `underline` sits on a divider across the page; `track` is the segmented look. */
  variant?: Look['variant'];
  /** Only the track has sizes: `sm` is for filters and rows of page controls. */
  size?: Look['size'];
  /** Names the set of tabs for assistive technology when no visible heading does. */
  'aria-label'?: string;
  children: ReactNode;
};

export function TabList({
  variant = 'underline',
  size = 'md',
  children,
  ...rest
}: TabListProps): ReactElement {
  return (
    <LookContext.Provider value={{ variant, size }}>
      <BaseTabs.List
        {...rest}
        className={variant === 'track' ? segments.track() : styles.underlineList}
      >
        {children}
        <BaseTabs.Indicator
          className={variant === 'track' ? segments.thumb : styles.underlineBar}
        />
      </BaseTabs.List>
    </LookContext.Provider>
  );
}

export type TabProps = {
  /** Matches the `value` of the TabPanel this tab shows. */
  value: string;
  disabled?: boolean;
  /** A 16px icon before the label, in the label's color. */
  icon?: IconName;
  /** A number shown after the label. */
  count?: ReactNode;
  children: ReactNode;
};

export function Tab({
  icon,
  count,
  children,
  link,
  ...rest
}: TabProps & { link?: ReactElement<Record<string, unknown>> }): ReactElement {
  const { variant, size } = useContext(LookContext);

  return (
    <BaseTabs.Tab
      {...rest}
      {...(link ? { render: link, nativeButton: false } : {})}
      className={
        variant === 'track' ? segments.segment({ size, iconOnly: false }) : styles.underlineTab
      }
    >
      {icon ? <Icon name={icon} /> : null}
      {children}
      {count === undefined ? null : <Count tone="accent">{count}</Count>}
    </BaseTabs.Tab>
  );
}

export type TabPanelProps = {
  /** Matches the `value` of the Tab that shows this panel. */
  value: string;
  children: ReactNode;
};

export function TabPanel(props: TabPanelProps): ReactElement {
  return <BaseTabs.Panel {...props} className={styles.panel} />;
}
