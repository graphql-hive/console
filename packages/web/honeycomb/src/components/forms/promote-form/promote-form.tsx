import type { ReactElement, ReactNode } from 'react';
import { Banner, CodeBlock, type CodeBlockProps } from '@graphql-hive/honeycomb-primitives';
import { Field } from '../field/field';
import { Form } from '../form/form';
import { Select, type SelectOption } from '../select/select';
import { promoteFormStyles as styles } from './promote-form.css';

export type PromoteFormProps = {
  /** The targets a version can go to. One it can't go to is `disabled`, with why as its description. */
  targets: readonly SelectOption[];
  /** The picked target's `value`. */
  target: string;
  onTargetChange: (target: string) => void;
  /** What the picked target serves now: "Serves 5d07af2, composed with 0.27.1." */
  targetHelp?: ReactNode;
  /** A warning about the picked target, such as one that composes with another version. */
  notice?: ReactNode;
  /** The command that promotes the version to the picked target, one entry a line. */
  command: readonly string[];
  /** The command's copy button. The host copies. */
  copy: NonNullable<CodeBlockProps['copy']>;
  /** Under the command: what happens to contracts, and the access token it needs. */
  note?: ReactNode;
  labels: {
    /** "Promote 8f3a2c1". */
    title: string;
    description: ReactNode;
    /** The field's name: "Promote to". */
    target: string;
    /** Over the command: "Command". */
    command: string;
  };
};

/**
 * Figma's Promote form, under a version's Promote action. It promotes nothing itself: it writes
 * the CLI command for the picked target, to run in a terminal or in CI, so it has no buttons.
 */
export function PromoteForm({
  targets,
  target,
  onTargetChange,
  targetHelp,
  notice,
  command,
  copy,
  note,
  labels,
}: PromoteFormProps): ReactElement {
  return (
    <Form title={labels.title} description={labels.description} onSubmit={() => {}}>
      <Field label={labels.target} help={targetHelp}>
        <Select
          aria-label={labels.target}
          value={target}
          onValueChange={onTargetChange}
          options={targets}
        />
      </Field>
      {notice ? <Banner tone="warning">{notice}</Banner> : null}
      <CodeBlock fileName={labels.command} lines={command} copy={copy} />
      {note ? <p className={styles.note}>{note}</p> : null}
    </Form>
  );
}
