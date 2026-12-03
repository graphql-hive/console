import { createContext, useContext, type ReactElement, type ReactNode } from 'react';
import { Tabs as BaseTabs } from '@base-ui/react/tabs';
import { Count } from '../count/count';
import { Icon, type IconName } from '../icon/icon';
import * as segments from '../segmented-control/segment.css';
import * as styles from './tabs.css';

type Look = { variant: 'underline' | 'track'; size: 'md' | 'sm' };

const LookContext = createContext<Look>({ variant: 'underline', size: 'md' });

export type TabsProps = Omit<BaseTabs.Root.Props, 'className' | 'style' | 'render'>;

/** Switches which view is shown. Holds a TabList and one TabPanel per Tab. */
export function Tabs(props: TabsProps): ReactElement {
  return <BaseTabs.Root {...props} />;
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
  /** A 16px icon before the label, in the label's colour. */
  icon?: IconName;
  /** A number shown after the label. */
  count?: ReactNode;
  children: ReactNode;
};

export function Tab({ icon, count, children, ...rest }: TabProps): ReactElement {
  const { variant, size } = useContext(LookContext);

  return (
    <BaseTabs.Tab
      {...rest}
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
