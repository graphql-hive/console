import type { ReactElement, ReactNode } from 'react';
import { Button, Input } from '@graphql-hive/honeycomb-primitives';
import { Field } from '../../forms/field/field';
import { Block, type BlockProps } from '../block/block';
import { slugBlockStyles } from './slug-block.css';

export type SlugBlockLabels = {
  /** The block's name: "Organization slug". */
  title: string;
  /** What the slug is for and what changing it breaks. */
  description: ReactNode;
  /** Names the field: "Slug". */
  field: string;
  save: string;
  /** For `view-only`: the permission that changing the slug needs. */
  viewOnly: ReactNode;
};

export type SlugBlockProps = Pick<BlockProps, 'variant' | 'onVariantChange' | 'styleLabels'> & {
  /** `view-only` shows the slug with no way to change it; `loading` has no slug yet. */
  state?: 'default' | 'view-only' | 'loading';
  value: string;
  onValueChange: (value: string) => void;
  onSave: () => void;
  /** The save is on its way: Save can't be pressed again. */
  saving?: boolean;
  /** Why the slug was turned down: "This slug is taken." */
  error?: ReactNode;
  labels: SlugBlockLabels;
};

/** Figma's Organization, Project and Target slug blocks: one field and Save. */
export function SlugBlock({
  state = 'default',
  value,
  onValueChange,
  onSave,
  saving = false,
  error,
  labels,
  ...style
}: SlugBlockProps): ReactElement {
  const viewOnly = state === 'view-only';
  const loading = state === 'loading';
  return (
    <Block {...style} label={labels.title}>
      <div className={slugBlockStyles.content}>
        <p className={slugBlockStyles.text}>{labels.description}</p>
        <form
          className={slugBlockStyles.form}
          onSubmit={event => {
            event.preventDefault();
            onSave();
          }}
        >
          <div className={slugBlockStyles.field}>
            {/* Figma draws no rejected slug: the Field's error line is a stand-in. */}
            <Field label={labels.field} error={viewOnly || loading ? undefined : error}>
              <Input
                value={loading ? '' : value}
                onChange={event => onValueChange(event.currentTarget.value)}
                readOnly={viewOnly}
                disabled={loading}
                spellCheck={false}
                autoComplete="off"
              />
            </Field>
          </div>
          {viewOnly ? null : (
            <span className={slugBlockStyles.save}>
              {/* Figma draws no saving state: a disabled Save is a stand-in. */}
              <Button type="submit" variant="secondary" size="sm" disabled={loading || saving}>
                {labels.save}
              </Button>
            </span>
          )}
        </form>
        {viewOnly ? <p className={slugBlockStyles.text}>{labels.viewOnly}</p> : null}
      </div>
    </Block>
  );
}
