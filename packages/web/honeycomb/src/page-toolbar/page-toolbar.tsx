import { useEffect, useState, type ReactElement } from 'react';
import { Button, type ButtonSplit } from '../button/button';
import { DropdownButton } from '../dropdown-button/dropdown-button';
import type { IconName } from '../icon/icon';
import type { MenuItems } from '../menu/menu';
import { PinButton, type PinButtonProps } from '../pin-button/pin-button';
import { Tooltip } from '../tooltip/tooltip';
import { pageToolbarStyles } from './page-toolbar.css';

export type PageToolbarAction = {
  label: string;
  icon?: IconName;
  disabled?: boolean;
  onClick: () => void;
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
   * step forward and the caret opens the other steps.
   */
  action?: PageToolbarAction & { split?: ButtonSplit };
  /** A second page action before the main one, such as Edit layout. Only shown with `action`. */
  secondaryAction?: PageToolbarAction;
  /** In the main action's place, when the page has several steps and no main one. */
  menuAction?: {
    label: string;
    icon?: IconName;
    disabled?: boolean;
    items: MenuItems;
  };
};

/** The floating toolbar at the top right of every page: Pin page, Copy link and the page's actions. */
export function PageToolbar({
  labels,
  pin,
  onCopyLink,
  action,
  secondaryAction,
  menuAction,
}: PageToolbarProps): ReactElement {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const tools = pin !== undefined || onCopyLink !== undefined;

  return (
    <div role="group" aria-label={labels.toolbar} className={pageToolbarStyles.toolbar}>
      {pin ? <PinButton {...pin} /> : null}
      {onCopyLink ? (
        <Tooltip content={copied ? labels.linkCopied : labels.copyLink} closeOnClick={false}>
          <Button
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
      {tools && (action || menuAction) ? <span className={pageToolbarStyles.separator} /> : null}
      {action && secondaryAction ? (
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
      {action ? (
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
    </div>
  );
}
