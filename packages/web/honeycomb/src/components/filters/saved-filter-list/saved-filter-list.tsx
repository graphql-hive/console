import type { ReactElement, ReactNode } from 'react';
import type { useRender } from '@base-ui/react/use-render';
import { RowContent } from '@graphql-hive/honeycomb-primitives';
import { menuStyles } from '@graphql-hive/honeycomb-primitives/components/floating/menu/menu.css';
import { FilterMenuList } from '../filter-menu/filter-menu';
import { savedFilterListStyles } from './saved-filter-list.css';

export type SavedFilterEntry = {
  /** Must be unique in the list. */
  id: string;
  name: string;
  /** The saved filter that is on. It gets a check. */
  current?: boolean;
  disabled?: boolean;
  /** Applies the filter. Close the menu here. */
  onSelect?: () => void;
  /** For a saved filter that is a URL. */
  href?: string;
  /** The router's link, such as TanStack's `<Link to="…" />`. Used with `href`. */
  render?: useRender.RenderProp;
};

export type SavedFilterListProps = {
  /** Names the list for assistive technology: "My saved filters". */
  label: string;
  /** The saved filters, in the order to show them. */
  items: readonly SavedFilterEntry[];
  /** What to say when there are none: "No saved filters yet". */
  empty: ReactNode;
};

/**
 * The saved filters of a page, to pick one. It goes in the `panel` of a FilterMenu row, with
 * `kind: 'menu'`.
 */
export function SavedFilterList({ label, items, empty }: SavedFilterListProps): ReactElement {
  return (
    <div className={savedFilterListStyles.list}>
      {items.length === 0 ? (
        <div role="menu" aria-label={label}>
          <div
            role="menuitem"
            tabIndex={-1}
            aria-disabled
            data-disabled=""
            className={menuStyles.row}
          >
            <RowContent>{empty}</RowContent>
          </div>
        </div>
      ) : (
        <FilterMenuList
          nested
          label={label}
          items={items.map(({ name, ...entry }) => ({ type: 'action', label: name, ...entry }))}
        />
      )}
    </div>
  );
}
