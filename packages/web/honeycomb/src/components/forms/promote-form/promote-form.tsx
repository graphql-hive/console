import type { ReactElement, ReactNode } from 'react';
import { Banner, Field, Select, type SelectOption } from '@graphql-hive/honeycomb-primitives';
import { CommandForm, type CommandFormProps } from '../command-form/command-form';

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
  copy: CommandFormProps['copy'];
  /** Under the command: what happens to contracts, and the access token it needs. */
  note?: ReactNode;
  labels: CommandFormProps['labels'] & {
    /** The field's name: "Promote to". */
    target: string;
  };
};

/** Figma's Promote form, under a version's Promote action: the command for the picked target. */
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
    <CommandForm command={command} copy={copy} note={note} labels={labels}>
      <Field label={labels.target} help={targetHelp}>
        <Select
          aria-label={labels.target}
          value={target}
          onValueChange={onTargetChange}
          options={targets}
        />
      </Field>
      {notice ? <Banner tone="warning">{notice}</Banner> : null}
    </CommandForm>
  );
}
