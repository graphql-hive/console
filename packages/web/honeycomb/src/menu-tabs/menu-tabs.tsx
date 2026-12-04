import type { ReactElement, ReactNode } from 'react';
import { Tabs as BaseTabs } from '@base-ui/react/tabs';
import { Count } from '../count/count';
import * as styles from './menu-tabs.css';

export type MenuTabsProps<Value extends string> = {
  value: Value;
  onValueChange: (value: Value) => void;
  /** Names the set of tabs for assistive technology. */
  label: string;
  /** MenuTab elements. */
  children: ReactNode;
};

/** Filter tabs inside a menu or panel: they narrow one list, they don't switch views. */
export function MenuTabs<Value extends string>({
  value,
  onValueChange,
  label,
  children,
}: MenuTabsProps<Value>): ReactElement {
  return (
    <BaseTabs.Root value={value} onValueChange={next => onValueChange(next as Value)}>
      <BaseTabs.List aria-label={label} activateOnFocus className={styles.list}>
        {children}
      </BaseTabs.List>
    </BaseTabs.Root>
  );
}

export type MenuTabProps = {
  value: string;
  /** How many rows the tab holds. */
  count?: ReactNode;
  /** Draws the count as a chip, for a number worth noticing such as your pins. */
  countChip?: boolean;
  children: ReactNode;
};

export function MenuTab({ value, count, countChip = false, children }: MenuTabProps): ReactElement {
  return (
    <BaseTabs.Tab value={value} className={styles.tab}>
      {children}
      {count === undefined ? null : countChip ? (
        <Count>{count}</Count>
      ) : (
        <span className={styles.count}>{count}</span>
      )}
    </BaseTabs.Tab>
  );
}
