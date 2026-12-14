import { useEffect, useRef, useState, type ReactElement, type ReactNode, type Ref } from 'react';
import {
  Button,
  Popover,
  Tooltip,
  type ButtonSplit,
  type IconName,
  type MenuItems,
} from '@graphql-hive/honeycomb-primitives';
import { DropdownButton } from '../dropdown-button/dropdown-button';
import { PinButton, type PinButtonProps } from '../pin-button/pin-button';
import { pageToolbarStyles } from './page-toolbar.css';

export type PageToolbarAction = {
  label: string;
  icon?: IconName;
  disabled?: boolean;
  /** Why the action is off, in a tip on it: the permission it needs. The button stays focusable. */
  disabledReason?: string;
  /** A bold line over the reason, when it needs a name: "This version can't be promoted". */
  disabledTitle?: string;
  onClick: () => void;
};

/** A short form that drops down under the page's main action, such as Create target. */
export type PageToolbarForm = {
  /** What the form is, for assistive technology: "Create a target". */
  label: string;
  open: boolean;
  /** The action, <kbd>esc</kbd> and a click outside ask for this. Close it too once the form is sent. */
  onOpenChange: (open: boolean) => void;
  /** A `Form` with its own title and actions. */
  content: ReactNode;
};

/** One action of a mode the page is in, such as Undo or Done while editing a layout. */
export type PageToolbarModeAction = PageToolbarAction & {
  /** `ghost` by default. `soft` is the one that ends the mode. */
  variant?: 'ghost' | 'secondary' | 'soft';
  /** The button, for a panel that opens beside it. */
  ref?: Ref<HTMLElement>;
};

export type PageToolbarLabels = {
  /** Names the toolbar for assistive technology, such as "Page". */
  toolbar: string;
  copyLink: string;
  /** Shown for a moment after copying, such as "Link copied". */
  linkCopied: string;
};

export type PageToolbarProps = {
  labels: PageToolbarLabels;
  /** Pin page. Leave it out on a page that can't be pinned. */
  pin?: PinButtonProps;
  /** Copy link. The toolbar confirms it; the host does the copying. */
  onCopyLink?: () => void;
  /**
   * The page's main action, such as New project. With `split` it has siblings: the label is the
   * step forward and the caret opens the other steps. With `form` it opens a short form under the
   * toolbar in place of `onClick`.
   */
  action?:
    | (PageToolbarAction & { split?: ButtonSplit })
    | (Omit<PageToolbarAction, 'onClick'> & {
        /** Opens under the toolbar with right edges aligned. The action stays pressed while it shows. */
        form: PageToolbarForm;
      });
  /**
   * A second page action before the main one, such as Edit layout. Only shown with `action` or
   * `menuAction`.
   */
  secondaryAction?: PageToolbarAction;
  /**
   * A short form the host opens under the toolbar itself, from a split action's label or steps or
   * from a `menuAction` row: the form that confirms a stage change. The host holds `open`.
   */
  form?: PageToolbarForm;
  /** In the main action's place, when the page has several steps and no main one. */
  menuAction?: {
    label: string;
    icon?: IconName;
    disabled?: boolean;
    items: MenuItems;
  };
  /**
   * The actions of a mode the page is in, such as Edit layout. While given, they take the place of
   * the page's own actions, and the focus follows from one set to the other.
   */
  modeActions?: PageToolbarModeAction[];
};

const off = (is: boolean) => (is ? { 'data-off': '' } : {});

/** The floating toolbar at the top right of every page: Pin page, Copy link and the page's actions. */
export function PageToolbar({
  labels,
  pin,
  onCopyLink,
  action,
  secondaryAction,
  menuAction,
  form,
  modeActions,
}: PageToolbarProps): ReactElement {
  const [copied, setCopied] = useState(false);
  const inMode = modeActions !== undefined;
  // The last mode's actions stay while they fade out.
  const [kept, setKept] = useState(modeActions);
  if (modeActions && modeActions !== kept) {
    setKept(modeActions);
  }
  // A mode that starts after the toolbar is on the page comes in from nothing.
  const [entered, setEntered] = useState(inMode);
  const root = useRef<HTMLDivElement>(null);
  const was = useRef(inMode);
  const handoff = useRef(false);

  useEffect(() => {
    if (!inMode || entered) {
      return;
    }
    const frame = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(frame);
  }, [inMode, entered]);

  // The focus follows from the set going out to the set coming in, once that one can take it.
  useEffect(() => {
    if (was.current !== inMode) {
      was.current = inMode;
      handoff.current = root.current?.contains(document.activeElement) ?? false;
    }
    if (handoff.current && (entered || !inMode)) {
      handoff.current = false;
      // The mode's last action ends it, so the same key goes in and comes back out.
      const buttons = root.current
        ?.querySelector(inMode ? '[data-mode]' : '[data-page]')
        ?.querySelectorAll<HTMLElement>(':is(button, a):not(:disabled)');
      buttons?.[inMode ? buttons.length - 1 : 0]?.focus();
    }
  }, [inMode, entered]);

  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const tools = pin !== undefined || onCopyLink !== undefined;
  const mode = modeActions ?? kept;

  return (
    <div ref={root} role="group" aria-label={labels.toolbar} className={pageToolbarStyles.toolbar}>
      {pin ? <PinButton {...pin} /> : null}
      {onCopyLink ? (
        <Tooltip content={copied ? labels.linkCopied : labels.copyLink} closeOnClick={false}>
          <Button
            tooltip={false}
            iconOnly
            variant="ghost"
            size="sm"
            icon={copied ? 'check' : 'link'}
            label={labels.copyLink}
            onClick={() => {
              onCopyLink();
              setCopied(true);
            }}
          />
        </Tooltip>
      ) : null}
      {tools && (action || menuAction || mode) ? (
        <span className={pageToolbarStyles.separator} />
      ) : null}
      <span className={pageToolbarStyles.group} data-page="" {...off(inMode)}>
        <span className={pageToolbarStyles.actions}>
          {(action || menuAction) && secondaryAction ? (
            <Button
              variant="ghost"
              size="sm"
              icon={secondaryAction.icon}
              disabled={secondaryAction.disabled}
              onClick={secondaryAction.onClick}
            >
              {secondaryAction.label}
            </Button>
          ) : null}
          {action?.disabled && action.disabledReason ? (
            <Tooltip title={action.disabledTitle} content={action.disabledReason}>
              <Button variant="soft" size="sm" icon={action.icon} disabled focusableWhenDisabled>
                {action.label}
              </Button>
            </Tooltip>
          ) : action && 'form' in action ? (
            <Popover
              kind="dialog"
              label={action.form.label}
              align="end"
              anchor={root}
              open={action.form.open}
              onOpenChange={action.form.onOpenChange}
              trigger={
                <Button variant="soft" size="sm" icon={action.icon} disabled={action.disabled}>
                  {action.label}
                </Button>
              }
            >
              {action.form.content}
            </Popover>
          ) : action ? (
            <Button
              variant="soft"
              size="sm"
              icon={action.icon}
              disabled={action.disabled}
              split={action.split}
              onClick={action.onClick}
            >
              {action.label}
            </Button>
          ) : menuAction ? (
            <DropdownButton
              size="sm"
              align="end"
              icon={menuAction.icon}
              disabled={menuAction.disabled}
              items={menuAction.items}
            >
              {menuAction.label}
            </DropdownButton>
          ) : null}
        </span>
      </span>
      {form ? (
        <Popover
          kind="dialog"
          label={form.label}
          align="end"
          anchor={root}
          open={form.open}
          onOpenChange={form.onOpenChange}
        >
          {form.content}
        </Popover>
      ) : null}
      {mode ? (
        <span className={pageToolbarStyles.group} data-mode="" {...off(!inMode || !entered)}>
          <span className={pageToolbarStyles.actions}>
            {mode.map(({ label, variant = 'ghost', ...button }) => (
              <Button key={label} variant={variant} size="sm" {...button}>
                {label}
              </Button>
            ))}
          </span>
        </span>
      ) : null}
    </div>
  );
}
