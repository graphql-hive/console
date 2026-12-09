import type { ReactElement, ReactNode } from 'react';
import { Input } from '@graphql-hive/honeycomb-primitives';
import { Field } from '../field/field';
import { Form } from '../form/form';
import { ProjectTypeInput, type ProjectTypeOption } from '../project-type-input/project-type-input';

export type CreateProjectValues = { slug: string; type: string; target: string };

export type CreateProjectFormProps = {
  values: CreateProjectValues;
  onValuesChange: (values: CreateProjectValues) => void;
  /** The server's message for a value, under its field. */
  errors?: { slug?: ReactNode; target?: ReactNode };
  /** The request failed for a reason that belongs to no field. */
  error?: ReactNode;
  /** The request is on its way: the button reads `labels.submitting` and can't be pressed. */
  busy?: boolean;
  /** Whether the slug is good enough to send. The button is off until it is. */
  valid: boolean;
  onSubmit: () => void;
  onCancel: () => void;
  types: readonly ProjectTypeOption[];
  labels: {
    title: ReactNode;
    description: ReactNode;
    slug: string;
    slugPlaceholder: string;
    slugHelp: ReactNode;
    type: string;
    target: string;
    targetHelp: ReactNode;
    cancel: string;
    submit: string;
    submitting: string;
  };
};

/** Figma's CreateProjectForm: a slug, a type and the first target. It goes under New project. */
export function CreateProjectForm({
  values,
  onValuesChange,
  errors,
  error,
  busy = false,
  valid,
  onSubmit,
  onCancel,
  types,
  labels,
}: CreateProjectFormProps): ReactElement {
  return (
    <Form
      title={labels.title}
      description={labels.description}
      error={error}
      actions={[
        { label: labels.cancel, variant: 'secondary', onClick: onCancel },
        {
          submit: true,
          label: busy ? labels.submitting : labels.submit,
          disabled: busy || !valid,
        },
      ]}
      onSubmit={onSubmit}
    >
      <Field label={labels.slug} help={labels.slugHelp} error={errors?.slug}>
        <Input
          name="slug"
          placeholder={labels.slugPlaceholder}
          spellCheck={false}
          autoComplete="off"
          value={values.slug}
          readOnly={busy}
          onChange={event => onValuesChange({ ...values, slug: event.currentTarget.value })}
        />
      </Field>
      <ProjectTypeInput
        label={labels.type}
        value={values.type}
        onValueChange={type => onValuesChange({ ...values, type })}
        options={types}
        disabled={busy}
      />
      <Field label={labels.target} help={labels.targetHelp} error={errors?.target}>
        <Input
          name="target"
          spellCheck={false}
          autoComplete="off"
          value={values.target}
          readOnly={busy}
          onChange={event => onValuesChange({ ...values, target: event.currentTarget.value })}
        />
      </Field>
    </Form>
  );
}
