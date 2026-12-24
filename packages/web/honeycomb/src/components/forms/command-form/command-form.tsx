import type { ReactElement, ReactNode } from 'react';
import { CodeBlock, type CodeBlockProps } from '@graphql-hive/honeycomb-primitives';
import { Form } from '../form/form';
import { commandFormStyles as styles } from './command-form.css';

export type CommandFormProps = {
  /** The command to run, one entry a line. */
  command: readonly string[];
  /** The command's copy button. The host copies. */
  copy: NonNullable<CodeBlockProps['copy']>;
  /** Under the command: what running it does, and the access token it needs. */
  note?: ReactNode;
  /** Fields over the command that change it, such as the target to promote to. */
  children?: ReactNode;
  labels: {
    /** "Retire web-app 4.12.0". */
    title: string;
    description: ReactNode;
    /** Over the command: "Command". */
    command: string;
  };
};

/**
 * A form that changes nothing itself: it writes the CLI command to run in a terminal or in CI, so
 * it has no buttons. Figma's Publish, Retire and Promote forms, under the action that opens them.
 */
export function CommandForm({
  command,
  copy,
  note,
  children,
  labels,
}: CommandFormProps): ReactElement {
  return (
    <Form title={labels.title} description={labels.description} onSubmit={() => {}}>
      {children}
      <CodeBlock fileName={labels.command} lines={command} copy={copy} />
      {note ? <p className={styles.note}>{note}</p> : null}
    </Form>
  );
}
