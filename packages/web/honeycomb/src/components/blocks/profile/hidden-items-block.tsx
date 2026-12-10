import type { ReactElement, ReactNode } from 'react';
import type { ButtonAction } from '@graphql-hive/honeycomb-primitives';
import { listStyles } from '@graphql-hive/honeycomb-primitives/styles/list.css';
import { Block, type BlockProps } from '../block/block';
import { BlockSkeleton } from '../block/block-skeleton';
import { ActionRow } from './action-row';
import { profileStyles } from './profile.css';

export type HiddenItem = {
  id: string;
  /** What was hidden: "Getting started", or a banner's first line. */
  title: string;
  /** Where it was hidden and when: "acme · hidden 21 Nov 2026". */
  description: ReactNode;
  /** Show again. */
  action: ButtonAction;
};

export type HiddenItemsBlockProps = Pick<
  BlockProps,
  'variant' | 'onVariantChange' | 'styleLabels'
> & {
  /** `empty` says nothing is hidden; `loading` doesn't know yet. */
  state?: 'list' | 'empty' | 'loading';
  items: readonly HiddenItem[];
  labels: {
    /** The block's name: "Hidden items". */
    title: string;
    /** What can be hidden and what showing it again does. */
    description: ReactNode;
    /** "You haven’t hidden anything." */
    empty: ReactNode;
  };
};

function HiddenItemsBlockItem({ title, description, action }: HiddenItem): ReactElement {
  return (
    <li>
      <ActionRow title={title} description={description} action={action} />
    </li>
  );
}

/**
 * Figma's Hidden items block, on Profile settings: the banners and Getting started rows a person
 * has closed, each with a way to bring it back.
 */
export function HiddenItemsBlock({
  state = 'list',
  items,
  labels,
  ...style
}: HiddenItemsBlockProps): ReactElement {
  if (state === 'empty') {
    return (
      <Block {...style} label={labels.title}>
        <p className={profileStyles.text}>{labels.empty}</p>
      </Block>
    );
  }
  return (
    // Figma draws no loading state: the block's skeleton under the description is a stand-in.
    <Block {...style} label={labels.title}>
      <div className={profileStyles.content}>
        <p className={profileStyles.text}>{labels.description}</p>
        {state === 'loading' ? (
          <BlockSkeleton kind="rows" />
        ) : (
          <ul className={listStyles.list}>
            {items.map(item => (
              <HiddenItemsBlockItem key={item.id} {...item} />
            ))}
          </ul>
        )}
      </div>
    </Block>
  );
}
