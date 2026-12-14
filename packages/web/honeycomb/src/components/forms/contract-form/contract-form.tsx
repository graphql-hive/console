import type { ReactElement, ReactNode } from 'react';
import { Checkbox, Input } from '@graphql-hive/honeycomb-primitives';
import { Scroller } from '@graphql-hive/honeycomb-primitives/scroller';
import { Field } from '../field/field';
import { Form } from '../form/form';
import { TagsField, type TagsFieldProps } from '../tags-field/tags-field';
import { contractFormStyles as styles } from './contract-form.css';

type ContractFormTags = Pick<
  TagsFieldProps,
  'label' | 'value' | 'onValueChange' | 'placeholder' | 'help' | 'error'
>;

export type ContractFormProps = {
  name: {
    label: string;
    value: string;
    onValueChange: (value: string) => void;
    help?: ReactNode;
    /** Why it was turned down. It takes the help line's place. */
    error?: ReactNode;
    /** For a contract that exists: gateways fetch it by this name, so it can't change. */
    readOnly?: boolean;
  };
  /** A field or type with one of these tags is in the contract. */
  included: ContractFormTags;
  /** A field or type with one of these tags is left out. */
  excluded: ContractFormTags;
  /** The tags both fields offer: the ones the latest schema version uses. */
  tags: readonly string[];
  /** Whether types nothing reaches any more are taken out of the contract's API schema. */
  removeUnreachable: {
    label: string;
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
  };
  /** What went wrong with saving it. Everything typed stays in place. */
  error?: ReactNode;
  /** The contract is being saved: both buttons wait. */
  busy?: boolean;
  labels: {
    cancel: string;
    /** "Create contract", or "Save" for a contract that exists. */
    submit: string;
    /** Names each tag list for assistive technology. */
    suggestions: string;
    /** Names a tag's remove button: "Remove public". */
    remove: (tag: string) => string;
  };
  onCancel: () => void;
  onSubmit: () => void;
};

/**
 * Figma's New contract and Edit contract: a name, the tags that put a field in or leave it out,
 * and what happens to types nothing reaches. It fills its sheet.
 */
export function ContractForm({
  name,
  included,
  excluded,
  tags,
  removeUnreachable,
  error,
  busy = false,
  labels,
  onCancel,
  onSubmit,
}: ContractFormProps): ReactElement {
  const tagLabels = { suggestions: labels.suggestions, remove: labels.remove };
  return (
    <Form
      fill
      error={error}
      onSubmit={() => {
        if (!busy) {
          onSubmit();
        }
      }}
      actions={[
        { label: labels.cancel, variant: 'secondary', disabled: busy, onClick: onCancel },
        { label: labels.submit, submit: true, disabled: busy },
      ]}
    >
      <Scroller className={styles.scroll} focusable={false}>
        <div className={styles.fields}>
          <Field label={name.label} help={name.help} error={name.error}>
            <Input
              spellCheck={false}
              autoComplete="off"
              readOnly={name.readOnly || busy}
              invalid={name.error ? true : undefined}
              value={name.value}
              onChange={event => name.onValueChange(event.currentTarget.value)}
            />
          </Field>
          <TagsField {...included} suggestions={tags} readOnly={busy} labels={tagLabels} />
          <TagsField {...excluded} suggestions={tags} readOnly={busy} labels={tagLabels} />
          <label className={styles.check}>
            <Checkbox
              checked={removeUnreachable.checked}
              disabled={busy}
              onCheckedChange={checked => removeUnreachable.onCheckedChange(checked)}
            />
            {removeUnreachable.label}
          </label>
        </div>
      </Scroller>
    </Form>
  );
}
