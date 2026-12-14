import { useRef, type ReactElement, type ReactNode } from 'react';
import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import { Kbd, KeyCombo, MenuSectionHead } from '@graphql-hive/honeycomb-primitives';
import { floatingStyles } from '@graphql-hive/honeycomb-primitives/components/floating/floating/floating.css';
import { Scroller } from '@graphql-hive/honeycomb-primitives/scroller';
import { useShortcut } from '../../../hooks/use-shortcut';
import { shortcutsListStyles } from './shortcuts-list.css';

export type ShortcutEntry = {
  /** What the shortcut does, such as "Search everything". */
  label: ReactNode;
  /** One to three keycaps, in the order they are pressed. */
  keys: readonly string[];
  /** For keys pressed one after another (G then O), not held together (⌘ K). */
  sequence?: boolean;
};

export type ShortcutGroupEntry = {
  /** The heading over the group, which also names it for assistive technology. */
  label: string;
  items: readonly ShortcutEntry[];
};

export type ShortcutsListLabels = {
  /** The panel's title, such as "Keyboard shortcuts". */
  title: string;
  /** The legend on the keycap in the head that says how to close, such as "esc". */
  closeKey: string;
  /** The word between the keys of a sequence, such as "then". */
  then: string;
};

export type ShortcutsListProps = {
  labels: ShortcutsListLabels;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Each group is a column. More than two wrap onto the next line. */
  groups: readonly ShortcutGroupEntry[];
  /** Opens and closes the list from anywhere on the page, such as `['?']`. */
  keys?: readonly string[];
};

type ShortcutsListItemProps = ShortcutEntry & { then: string };

function ShortcutsListItem({ label, keys, sequence, then }: ShortcutsListItemProps): ReactElement {
  return (
    <div className={shortcutsListStyles.row}>
      <dt className={shortcutsListStyles.label}>{label}</dt>
      <dd className={shortcutsListStyles.keys}>
        <KeyCombo keys={keys} then={sequence ? then : undefined} />
      </dd>
    </div>
  );
}

type ShortcutsListGroupProps = ShortcutGroupEntry & { then: string };

function ShortcutsListGroup({ label, items, then }: ShortcutsListGroupProps): ReactElement {
  return (
    <div className={shortcutsListStyles.group}>
      <MenuSectionHead>{label}</MenuSectionHead>
      <dl aria-label={label} className={shortcutsListStyles.group}>
        {items.map((shortcut, index) => (
          <ShortcutsListItem key={index} then={then} {...shortcut} />
        ))}
      </dl>
    </div>
  );
}

/** The list of keyboard shortcuts, over a scrim. It only shows them; the host makes them work. */
export function ShortcutsList({
  labels,
  open,
  onOpenChange,
  groups,
  keys,
}: ShortcutsListProps): ReactElement {
  const popup = useRef<HTMLDivElement>(null);
  useShortcut(keys, () => onOpenChange(!open));

  return (
    <BaseDialog.Root open={open} onOpenChange={next => onOpenChange(next)}>
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className={floatingStyles.scrim} />
        <BaseDialog.Popup
          ref={popup}
          initialFocus={popup}
          className={`${floatingStyles.floating({ kind: 'panel' })} ${shortcutsListStyles.popup}`}
        >
          <div className={shortcutsListStyles.head}>
            <BaseDialog.Title className={shortcutsListStyles.title}>
              {labels.title}
            </BaseDialog.Title>
            <Kbd>{labels.closeKey}</Kbd>
          </div>
          <Scroller>
            <div className={shortcutsListStyles.body}>
              {groups.map(group => (
                <ShortcutsListGroup key={group.label} then={labels.then} {...group} />
              ))}
            </div>
          </Scroller>
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}
