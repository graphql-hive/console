import type { ReactElement, ReactNode } from 'react';
import { Input, Textarea } from '@graphql-hive/honeycomb-primitives';
import { Field } from '../../forms/field/field';
import { Block, type BlockProps } from '../block/block';
import { proposalsStyles as styles } from './proposals.css';

export type ProposalDetailsProps = Pick<
  BlockProps,
  'variant' | 'onVariantChange' | 'styleLabels'
> & {
  title: string;
  onTitleChange: (title: string) => void;
  description: string;
  onDescriptionChange: (description: string) => void;
  /** What is wrong with the title. */
  titleError?: ReactNode;
  /** Holds both fields still, as while the proposal is being saved. */
  readOnly?: boolean;
  labels: {
    /** The block's name: "Details". */
    heading: string;
    title: string;
    /** Stands in the empty title: "What is changing". */
    titlePlaceholder?: string;
    description: string;
    /** Stands in the empty description: "Why, and what reviewers should know". */
    descriptionPlaceholder?: string;
  };
};

/** Figma's Details tray beside a proposal's editor: the proposal's title and description. */
export function ProposalDetails({
  title,
  onTitleChange,
  description,
  onDescriptionChange,
  titleError,
  readOnly = false,
  labels,
  variant = 'tray',
  ...style
}: ProposalDetailsProps): ReactElement {
  return (
    <Block {...style} variant={variant} label={labels.heading}>
      <div className={styles.details}>
        <Field label={labels.title} error={titleError}>
          <Input
            name="title"
            placeholder={labels.titlePlaceholder}
            value={title}
            readOnly={readOnly}
            onChange={event => onTitleChange(event.currentTarget.value)}
          />
        </Field>
        <Field label={labels.description}>
          <Textarea
            name="description"
            placeholder={labels.descriptionPlaceholder}
            value={description}
            readOnly={readOnly}
            onChange={event => onDescriptionChange(event.currentTarget.value)}
          />
        </Field>
      </div>
    </Block>
  );
}
