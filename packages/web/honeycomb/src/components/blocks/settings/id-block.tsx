import type { ReactElement } from 'react';
import { Field, Input, useCopied } from '@graphql-hive/honeycomb-primitives';
import { Block, type BlockProps } from '../block/block';
import { idBlockStyles } from './id-block.css';

export type IdBlockLabels = {
  /** The block's name, and the field's: "Organization ID". */
  title: string;
  /** Names the copy button: "Copy organization ID". */
  copy: string;
  /** The button's name for a moment after it is pressed: "Copied". */
  copied: string;
};

export type IdBlockProps = Pick<BlockProps, 'variant' | 'onVariantChange' | 'styleLabels'> & {
  /** `loading` has no ID yet, and nothing to copy. */
  state?: 'default' | 'loading';
  value: string;
  /** Put the ID on the clipboard. The button shows a check for a moment afterwards. */
  onCopy: () => void;
  labels: IdBlockLabels;
};

/** Figma's Organization ID block: an ID to read and copy, never to change. */
export function IdBlock({
  state = 'default',
  value,
  onCopy,
  labels,
  ...style
}: IdBlockProps): ReactElement {
  const loading = state === 'loading';
  const [copied, markCopied] = useCopied();

  return (
    <Block {...style} label={labels.title}>
      <div className={idBlockStyles.field}>
        <Field label={labels.title}>
          <Input
            value={loading ? '' : value}
            readOnly
            trailingAction={
              loading
                ? undefined
                : {
                    icon: copied ? 'check' : 'copy',
                    label: copied ? labels.copied : labels.copy,
                    onClick: () => {
                      onCopy();
                      markCopied(true);
                    },
                  }
            }
          />
        </Field>
      </div>
    </Block>
  );
}
