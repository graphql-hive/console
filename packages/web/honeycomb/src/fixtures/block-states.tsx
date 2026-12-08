import type { ReactElement, ReactNode } from 'react';
import {
  BlockMessage,
  type BlockMessageKind,
} from '../components/blocks/block-message/block-message';
import { Block, type BlockProps } from '../components/blocks/block/block';
import { blockPreviewStyles } from '../components/blocks/block/block.preview.css';

type Size = keyof typeof blockPreviewStyles.width;

export type BlockStageProps = Pick<BlockProps, 'label' | 'count' | 'footer' | 'variant'> & {
  /** The width Figma draws the block at: `s` a quarter of the page, `m` half, `l` three quarters, `full` all of it. */
  size?: Size;
  children?: ReactNode;
  loading?: boolean;
  skeleton?: BlockProps['skeleton'];
};

/** One block in a preview, at the width Figma draws it. */
export function BlockStage({ size = 's', variant = 'panel', ...block }: BlockStageProps) {
  return (
    <div className={blockPreviewStyles.width[size]}>
      <Block variant={variant} {...block} />
    </div>
  );
}

/** `loading` and `error` are the same in every block; a message state says its own sentence. */
export type BlockStateFixture =
  | 'loading'
  | 'error'
  | { kind: BlockMessageKind; icon?: boolean; text: string; action?: string };

export type BlockStatesProps = {
  label: string;
  size?: Size;
  skeleton?: BlockProps['skeleton'];
  /** `wrap` sets narrow blocks side by side. */
  layout?: 'stack' | 'wrap';
  states: readonly BlockStateFixture[];
  /** More stages after the states, such as a populated edge case. */
  children?: ReactNode;
};

const act = (label: string) => ({ label, onClick: () => undefined });

/** The states a block shows in place of its content, as every content block's States preview. */
export function BlockStates({
  label,
  size = 's',
  skeleton = 'rows',
  layout = 'stack',
  states,
  children,
}: BlockStatesProps): ReactElement {
  return (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles[layout]}>
        {states.map((state, index) =>
          state === 'loading' ? (
            <BlockStage key={index} label={label} size={size} loading skeleton={skeleton} />
          ) : (
            <BlockStage key={index} label={label} size={size}>
              {state === 'error' ? (
                <BlockMessage kind="error" icon={false} action={act('Retry')}>
                  Couldn’t load this block.
                </BlockMessage>
              ) : (
                <BlockMessage
                  kind={state.kind}
                  icon={state.icon ?? state.kind !== 'empty'}
                  action={state.action ? act(state.action) : undefined}
                >
                  {state.text}
                </BlockMessage>
              )}
            </BlockStage>
          ),
        )}
        {children}
      </div>
    </div>
  );
}
