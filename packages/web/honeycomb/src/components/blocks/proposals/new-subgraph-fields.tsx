import type { ReactElement, ReactNode } from 'react';
import { Field, Input, Stack } from '@graphql-hive/honeycomb-primitives';

export type NewSubgraphFieldsProps = {
  name: string;
  onNameChange: (name: string) => void;
  url: string;
  onUrlChange: (url: string) => void;
  /** What is wrong with the name, such as one a subgraph already has. */
  nameError?: ReactNode;
  /** Holds both fields still, as while the proposal is being saved. */
  readOnly?: boolean;
  labels: {
    name: string;
    url: string;
    /** Under the URL: "Where the gateway reaches this subgraph." */
    urlHelp?: ReactNode;
  };
};

/**
 * Figma's New subgraph fields, under a proposal's subgraph list: the name and URL of a subgraph the
 * proposal adds. Its schema is written in the editor like any other.
 */
export function NewSubgraphFields({
  name,
  onNameChange,
  url,
  onUrlChange,
  nameError,
  readOnly = false,
  labels,
}: NewSubgraphFieldsProps): ReactElement {
  return (
    <Stack gap={3}>
      <Field label={labels.name} error={nameError}>
        <Input
          name="subgraph-name"
          value={name}
          readOnly={readOnly}
          onChange={event => onNameChange(event.currentTarget.value)}
        />
      </Field>
      <Field label={labels.url} help={labels.urlHelp}>
        <Input
          name="subgraph-url"
          type="url"
          value={url}
          readOnly={readOnly}
          onChange={event => onUrlChange(event.currentTarget.value)}
        />
      </Field>
    </Stack>
  );
}
