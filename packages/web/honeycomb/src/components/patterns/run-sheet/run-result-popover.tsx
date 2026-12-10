import { useState, type ReactElement, type ReactNode, type RefObject } from 'react';
import { Link, Popover, Status, type LinkProps } from '@graphql-hive/honeycomb-primitives';
import { RunSheetBlock } from './run-sheet-block';
import { runResultPopoverStyles as styles } from './run-result-popover.css';

export type RunResultPopoverProps = {
  /** The Run button that was pressed. The popover hangs under it. */
  anchor: RefObject<Element | null>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** What the popover is, for assistive technology: "Result of InviteDialog". */
  label: string;
  /** The document that ran. It is closed until its label is pressed. */
  operation: { label: string; code: string };
  /**
   * The response, or what stands in for one. The label says how the run went:
   * "InviteDialog · 200 · 142 ms", "InviteDialog · running", "InviteDialog · no response".
   */
  response: { label: string; code: string; language?: 'json' | 'text' };
  /** Under a response that came back with errors: "1 GraphQL error". */
  errors?: ReactNode;
  /** Under a run that got no response: what may have gone wrong. */
  note?: ReactNode;
  openInLab: LinkProps;
};

/**
 * Figma's RunResultPopover: what an operation run in one click shows, under its Run button. The
 * host decides what the response says, so running, data, errors and no response are all this.
 */
export function RunResultPopover({
  anchor,
  open,
  onOpenChange,
  label,
  operation,
  response,
  errors,
  note,
  openInLab,
}: RunResultPopoverProps): ReactElement {
  const [document, setDocument] = useState<'closed' | 'open'>('closed');
  return (
    <Popover
      kind="panel"
      label={label}
      anchor={anchor}
      align="end"
      open={open}
      onOpenChange={onOpenChange}
    >
      <div className={styles.root}>
        <RunSheetBlock
          label={operation.label}
          code={operation.code}
          toggle={document}
          onToggleChange={setDocument}
        />
        <RunSheetBlock
          label={response.label}
          code={response.code}
          language={response.language ?? 'json'}
        />
        {errors ? <Status tone="danger">{errors}</Status> : null}
        {note ? <p className={styles.note}>{note}</p> : null}
        <span className={styles.link}>
          <Link kind="internal" {...openInLab} />
        </span>
      </div>
    </Popover>
  );
}
