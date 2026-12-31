import type { ReactElement, RefObject } from 'react';
import { RunResult } from '@graphql-hive/apiary/components';
import { ApiaryProvider } from '@graphql-hive/apiary/state';
import { Link, Popover, type LinkProps } from '@graphql-hive/honeycomb-primitives';
import type { RunApiary } from './run-apiary';

export type RunResultPopoverProps = {
  /** The Run button that was pressed. The popover hangs under it. */
  anchor: RefObject<Element | null>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** What the popover is, for assistive technology: "Result of InviteDialog". */
  label: string;
  /** The runner's store: `defaults.query` is the operation that runs as the popover opens. */
  apiary: RunApiary;
  openInLab: LinkProps;
};

/**
 * Figma's RunResultPopover: Apiary's RunResult under the Run button that was pressed. The store
 * runs the operation as it opens, so running, data, errors and no response all come from the run.
 */
export function RunResultPopover({
  anchor,
  open,
  onOpenChange,
  label,
  apiary,
  openInLab,
}: RunResultPopoverProps): ReactElement {
  return (
    <Popover
      kind="panel"
      label={label}
      anchor={anchor}
      align="end"
      open={open}
      onOpenChange={onOpenChange}
    >
      <ApiaryProvider {...apiary}>
        <RunResult autoRun end={<Link kind="internal" {...openInLab} />} />
      </ApiaryProvider>
    </Popover>
  );
}
