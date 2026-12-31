import type { ReactElement, ReactNode } from 'react';
import { Button, Row } from '@graphql-hive/honeycomb-primitives';
import { checkRulesStyles as styles } from './check-rules.css';

export type RuleSave = {
  /** "Save". */
  label: string;
  onClick: () => void;
  /** Nothing to save, or a save under way. */
  disabled?: boolean;
  /** Where the block's fields stand, beside the button: "Unsaved changes", "All changes saved". */
  status?: ReactNode;
};

/** The Save button under a rule's fields. It is primary while there is something to save. */
export function SaveRow({ label, onClick, disabled = false, status }: RuleSave): ReactElement {
  return (
    <Row gap={3} wrap>
      <Button
        size="sm"
        variant={disabled ? 'secondary' : 'primary'}
        disabled={disabled}
        onClick={onClick}
      >
        {label}
      </Button>
      {status ? (
        <span className={styles.status} aria-live="polite">
          {status}
        </span>
      ) : null}
    </Row>
  );
}
