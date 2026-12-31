import type { ReactElement, ReactNode } from 'react';
import { Tabs as BaseTabs } from '@base-ui/react/tabs';
import { Count } from '@graphql-hive/honeycomb-primitives';
import { menuTabsStyles } from './menu-tabs.css';

export type MenuTabsProps<Value extends string> = {
  value: Value;
  onValueChange: (value: Value) => void;
  /** Names the set of tabs for assistive technology. */
  label: string;
  /** The tabs, in order. */
  tabs: readonly MenuTabEntry<Value>[];
};

export type MenuTabEntry<Value extends string = string> = {
  value: Value;
  label: ReactNode;
  /** How many rows the tab holds. */
  count?: ReactNode;
  /** Draws the count as a chip, for a number worth noticing such as your pins. */
  countChip?: boolean;
};

function MenuTabsItem({ value, label, count, countChip = false }: MenuTabEntry): ReactElement {
  return (
    <BaseTabs.Tab value={value} className={menuTabsStyles.tab}>
      {label}
      {count === undefined ? null : countChip ? (
        <Count>{count}</Count>
      ) : (
        <span className={menuTabsStyles.count}>{count}</span>
      )}
    </BaseTabs.Tab>
  );
}

/** Filter tabs inside a menu or panel: they narrow one list, they don't switch views. */
export function MenuTabs<Value extends string>({
  value,
  onValueChange,
  label,
  tabs,
}: MenuTabsProps<Value>): ReactElement {
  return (
    <BaseTabs.Root value={value} onValueChange={next => onValueChange(next as Value)}>
      <BaseTabs.List aria-label={label} activateOnFocus className={menuTabsStyles.list}>
        {tabs.map(tab => (
          <MenuTabsItem key={tab.value} {...tab} />
        ))}
      </BaseTabs.List>
    </BaseTabs.Root>
  );
}
