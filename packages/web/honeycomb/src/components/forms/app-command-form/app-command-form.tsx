import type { ReactElement, ReactNode } from 'react';
import { CodeBlock, type CodeBlockProps } from '@graphql-hive/honeycomb-primitives';
import { Form } from '../form/form';
import { appCommandFormStyles as styles } from './app-command-form.css';

export type AppCommandFormProps = {
  /** The command that publishes or retires the deployment, one entry a line. */
  command: readonly string[];
  /** The command's copy button. The host copies. */
  copy: NonNullable<CodeBlockProps['copy']>;
  /** Under the command: whether the app rules allow it, and the access token it needs. */
  note?: ReactNode;
  labels: {
    /** "Retire web-app 4.12.0". */
    title: string;
    description: ReactNode;
    /** Over the command: "Command". */
    command: string;
  };
};

/**
 * Figma's Publish and Retire forms, under an app deployment's action. Neither changes the
 * deployment itself: each writes the CLI command to run in a terminal or in CI, so it has no
 * buttons.
 */
export function AppCommandForm({ command, copy, note, labels }: AppCommandFormProps): ReactElement {
  return (
    <Form title={labels.title} description={labels.description} onSubmit={() => {}}>
      <CodeBlock fileName={labels.command} lines={command} copy={copy} />
      {note ? <p className={styles.note}>{note}</p> : null}
    </Form>
  );
}
