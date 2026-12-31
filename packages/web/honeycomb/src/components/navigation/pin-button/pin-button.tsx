import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
} from 'react';
import { Popover as BasePopover } from '@base-ui/react/popover';
import { space } from '@graphql-hive/design-tokens';
import {
  Button,
  Icon,
  ItemEnd,
  MenuDivider,
  rowAttributes,
  RowContent,
  SearchField,
  Tooltip,
} from '@graphql-hive/honeycomb-primitives';
import { floatingStyles } from '@graphql-hive/honeycomb-primitives/components/floating/floating/floating.css';
import { menuStyles } from '@graphql-hive/honeycomb-primitives/components/floating/menu/menu.css';
import { useActiveDescendant } from '@graphql-hive/honeycomb-primitives/hooks/use-active-descendant';
import { Scroller } from '@graphql-hive/honeycomb-primitives/scroller';
import { pinButtonStyles } from './pin-button.css';

export type PinButtonGroup = {
  id: string;
  name: string;
  /** How many pins the group holds. */
  count: number;
};

export type PinButtonLabels = {
  /** The button's name and its tip while the page isn't pinned, such as "Pin page". */
  pin: string;
  /** The confirmation's button that removes the pin, such as "Unpin". */
  unpin: string;
  /** The name of the pins that are in no group. */
  ungrouped: string;
  /** Names the confirmation for assistive technology, such as "Pinned". */
  pinned: string;
  /** The confirmation, such as "Pinned to On-call". */
  pinnedTo: (group: string) => string;
  /** The button that opens the group picker. */
  change: string;
  /** Names the group picker and its field, such as "Pin Insights to a group". */
  chooseGroup: (page: string) => string;
  filterPlaceholder: (page: string) => string;
  clearFilter: string;
  /** Names the list of groups for assistive technology. */
  groups: string;
  /** Marks the group the pin is in, for assistive technology. */
  pinnedHere: string;
  newGroup: string;
  /** Names the new group's field for assistive technology. */
  nameNewGroup: string;
  newGroupPlaceholder: string;
};

export type PinButtonProps = {
  labels: PinButtonLabels;
  pinned: boolean;
  /** The page's name, such as Insights. */
  page: string;
  /** Where the page is, such as "storefront-api / production". */
  place?: string;
  /** The person's pin groups, in their order. */
  groups: readonly PinButtonGroup[];
  /** The id of the group the pin is in. Leave it out for Ungrouped. */
  group?: string;
  /** A new pin goes to Ungrouped. */
  onPinnedChange: (pinned: boolean) => void;
  /** Called with a group's id, or with nothing for Ungrouped. */
  onGroupChange: (group: string | undefined) => void;
  /** Makes a group with this name and moves the pin into it. */
  onCreateGroup: (name: string) => void;
  /** How long the confirmation stays, in milliseconds. */
  duration?: number;
};

type Showing = 'closed' | 'confirmation' | 'groups';

type PinGroupOptionProps = {
  id: string;
  index: number;
  name: string;
  count?: number;
  /** The page is pinned in this group. */
  picked: boolean;
  /** The keyboard or the pointer is on this row. */
  active: boolean;
  /** Names the tick of the picked group. */
  pickedLabel: string;
  onActive: (index: number) => void;
  onChoose: (index: number) => void;
};

function PinGroupOption({
  id,
  index,
  name,
  count,
  picked,
  active,
  pickedLabel,
  onActive,
  onChoose,
}: PinGroupOptionProps): ReactElement {
  return (
    <div
      id={id}
      role="option"
      tabIndex={-1}
      aria-selected={picked}
      {...rowAttributes({})}
      {...(active ? { 'data-highlighted': '' } : {})}
      onPointerMove={() => onActive(index)}
      onClick={() => onChoose(index)}
    >
      <RowContent
        start={
          picked ? (
            <span className={menuStyles.lead}>
              <Icon name="check" label={pickedLabel} />
            </span>
          ) : (
            <span className={pinButtonStyles.lead} />
          )
        }
        count={active ? undefined : count}
        end={active ? <ItemEnd shortcut={['↵']} /> : null}
      >
        {name}
      </RowContent>
    </div>
  );
}

/**
 * The page's pin button. Pinning confirms under the button for a few seconds; on a pinned page the
 * button opens the same confirmation and keeps it open. Change there swaps it for the group picker,
 * and Unpin removes the pin.
 */
export function PinButton({
  labels,
  pinned,
  page,
  place,
  groups,
  group,
  onPinnedChange,
  onGroupChange,
  onCreateGroup,
  duration = 4000,
}: PinButtonProps): ReactElement {
  const id = useId();
  const button = useRef<HTMLElement>(null);
  const filter = useRef<HTMLInputElement>(null);
  const nameField = useRef<HTMLInputElement>(null);
  const [showing, setShowing] = useState<Showing>('closed');
  // The last thing shown, so the popup doesn't empty while it fades out.
  const [last, setLast] = useState<Exclude<Showing, 'closed'>>('confirmation');
  const [held, setHeld] = useState(false);
  // Opened from a pinned page: it stays until dismissed.
  const [kept, setKept] = useState(false);
  const [query, setQuery] = useState('');
  const [naming, setNaming] = useState(false);

  const show = (next: Showing) => {
    setShowing(next);
    if (next !== 'closed') {
      setLast(next);
    }
  };

  useEffect(() => {
    if (showing !== 'confirmation' || held || kept) {
      return;
    }
    const timer = setTimeout(() => setShowing('closed'), duration);
    return () => clearTimeout(timer);
  }, [showing, held, kept, duration, group]);

  // Focus moves in the commit that swaps the content, so it never falls out of the popup.
  useLayoutEffect(() => {
    if (showing === 'groups') {
      (naming ? nameField : filter).current?.focus();
    }
  }, [showing, naming]);

  const text = query.trim().toLowerCase();
  const options = [{ id: undefined, name: labels.ungrouped, count: undefined }, ...groups].filter(
    option => option.name.toLowerCase().includes(text),
  );
  // One more stop after the groups, for New group.
  const {
    active: at,
    setActive,
    optionId,
    onMoveKey,
  } = useActiveDescendant({ count: options.length + 1 });

  const openGroups = () => {
    setQuery('');
    setNaming(false);
    setActive(Math.max(0, groups.findIndex(option => option.id === group) + 1));
    show('groups');
  };

  const confirm = () => {
    button.current?.focus();
    setHeld(false);
    show('confirmation');
  };

  const choose = (index: number) => {
    const option = options[index];
    if (!option) {
      setNaming(true);
      return;
    }
    if (option.id !== group) {
      onGroupChange(option.id);
    }
    confirm();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!onMoveKey(event) && event.key === 'Enter') {
      event.preventDefault();
      choose(at);
    }
  };

  const unpin = () => {
    button.current?.focus();
    onPinnedChange(false);
    setShowing('closed');
  };

  const groupName = groups.find(option => option.id === group)?.name ?? labels.ungrouped;
  const content = showing === 'closed' ? last : showing;

  return (
    <BasePopover.Root
      open={showing !== 'closed'}
      onOpenChange={(next, details) => {
        // The button's own click decides what the popup does.
        if (!next && details.reason !== 'trigger-press') {
          setShowing('closed');
        }
      }}
    >
      <Tooltip
        content={pinned ? labels.pinnedTo(groupName) : labels.pin}
        disabled={showing !== 'closed'}
      >
        <BasePopover.Trigger
          render={
            <Button
              ref={button}
              iconOnly
              variant="ghost"
              size="sm"
              icon="push-pin"
              label={labels.pin}
              aria-pressed={pinned}
              onClick={() => {
                setHeld(false);
                if (pinned) {
                  setKept(true);
                  show(showing === 'closed' ? 'confirmation' : 'closed');
                  return;
                }
                onPinnedChange(true);
                setKept(false);
                show('confirmation');
              }}
            />
          }
        />
      </Tooltip>
      <BasePopover.Portal>
        <BasePopover.Positioner
          side="bottom"
          align="end"
          sideOffset={space[1.5]}
          className={floatingStyles.positioner}
        >
          <BasePopover.Popup
            aria-label={content === 'groups' ? labels.chooseGroup(page) : labels.pinned}
            initialFocus={false}
            className={`${floatingStyles.floating({ kind: 'menu' })} ${pinButtonStyles.popup}`}
            data-showing={content}
            onPointerEnter={() => setHeld(true)}
            onPointerLeave={() => setHeld(false)}
            onFocus={() => setHeld(true)}
            onBlur={() => setHeld(false)}
          >
            {content === 'confirmation' ? (
              <>
                <span className={pinButtonStyles.pin}>
                  <Icon name="push-pin" />
                </span>
                <span className={pinButtonStyles.text}>
                  <span className={pinButtonStyles.message} role="status">
                    {labels.pinnedTo(groupName)}
                  </span>
                  <span className={pinButtonStyles.page}>
                    {place ? `${page} · ${place}` : page}
                  </span>
                </span>
                <span className={pinButtonStyles.actions}>
                  <Button variant="ghost" size="sm" onClick={openGroups}>
                    {labels.change}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={unpin}>
                    {labels.unpin}
                  </Button>
                </span>
              </>
            ) : (
              <>
                <SearchField
                  ref={filter}
                  variant="inset"
                  label={labels.chooseGroup(page)}
                  clearLabel={labels.clearFilter}
                  placeholder={labels.filterPlaceholder(page)}
                  role="combobox"
                  aria-expanded
                  aria-controls={`${id}-groups`}
                  aria-activedescendant={naming ? undefined : optionId(at)}
                  value={query}
                  onValueChange={next => {
                    setQuery(next);
                    setActive(0);
                  }}
                  onKeyDown={onKeyDown}
                />
                <MenuDivider />
                <Scroller maxHeight={256} focusable={false}>
                  <div
                    id={`${id}-groups`}
                    role="listbox"
                    tabIndex={-1}
                    aria-label={labels.groups}
                    className={pinButtonStyles.list}
                    // Clicking a group must not take focus from the filter.
                    onMouseDown={event => {
                      if (!(event.target instanceof HTMLInputElement)) {
                        event.preventDefault();
                      }
                    }}
                  >
                    {options.map((option, index) => (
                      <PinGroupOption
                        key={option.id ?? ''}
                        id={optionId(index)}
                        index={index}
                        name={option.name}
                        count={option.count}
                        picked={option.id === group}
                        active={index === at && !naming}
                        pickedLabel={labels.pinnedHere}
                        onActive={setActive}
                        onChoose={choose}
                      />
                    ))}
                    <MenuDivider />
                    {naming ? (
                      <label {...rowAttributes({})} data-highlighted="">
                        <span className={menuStyles.lead}>
                          <Icon name="plus" />
                        </span>
                        <input
                          ref={nameField}
                          className={pinButtonStyles.name}
                          aria-label={labels.nameNewGroup}
                          placeholder={labels.newGroupPlaceholder}
                          defaultValue={query.trim()}
                          autoComplete="off"
                          onBlur={() => setNaming(false)}
                          onKeyDown={event => {
                            const name = event.currentTarget.value.trim();
                            if (event.key === 'Enter' && name) {
                              // Or the Enter would also press the pin button that takes the focus.
                              event.preventDefault();
                              onCreateGroup(name);
                              confirm();
                            } else if (event.key === 'Escape') {
                              event.stopPropagation();
                              filter.current?.focus();
                            }
                          }}
                        />
                      </label>
                    ) : (
                      <div
                        id={optionId(options.length)}
                        role="option"
                        tabIndex={-1}
                        aria-selected={false}
                        {...rowAttributes({})}
                        {...(at === options.length ? { 'data-highlighted': '' } : {})}
                        onPointerMove={() => setActive(options.length)}
                        onClick={() => setNaming(true)}
                      >
                        <RowContent icon="plus">{labels.newGroup}</RowContent>
                      </div>
                    )}
                  </div>
                </Scroller>
              </>
            )}
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}
