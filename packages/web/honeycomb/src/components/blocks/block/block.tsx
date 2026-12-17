import type { ReactElement, ReactNode } from 'react';
import {
  Card,
  Link,
  SectionHead,
  Tag,
  type CardProps,
  type LinkProps,
  type SectionHeadProps,
} from '@graphql-hive/honeycomb-primitives';
import { revealScope } from '@graphql-hive/honeycomb-primitives/components/primitives/section-head/section-head.css';
import { BlockSkeleton, type BlockSkeletonKind } from './block-skeleton';
import { blockStyles } from './block.css';

export type BlockContentProps = Pick<
  SectionHeadProps,
  'label' | 'labelRender' | 'count' | 'meta' | 'link' | 'control' | 'menu'
> & {
  /** Where the block reads from when that isn't the page it is on: "storefront-api / production". */
  scope?: ReactNode;
  /** The filters or the time window the block reads: "2 filters · last 7 days". */
  filters?: ReactNode;
  /** A quiet line under the head, for the scope in words. */
  subLine?: ReactNode;
  /** One or two sentences that say what the block shows. */
  description?: ReactNode;
  /** Shows quiet shapes in place of the content. */
  loading?: boolean;
  /** The shapes to show while loading: `rows` by default. */
  skeleton?: BlockSkeletonKind;
  /** For a `stat` skeleton, how many stats the row will hold. */
  skeletonCount?: number;
  /** A link under the content, such as All activity. */
  footer?: LinkProps;
  /** `false` leaves the head out, for a row of stats that says what it is. `label` still names the block. */
  showHead?: boolean;
  /** The content. A block with a control in its head keeps 8px over it. */
  children?: ReactNode;
};

/** The parts of a block, top to bottom. */
export function BlockContent({
  scope,
  filters,
  subLine,
  description,
  loading = false,
  skeleton = 'rows',
  skeletonCount,
  footer,
  showHead = true,
  children,
  labelRender = <h2 />,
  ...head
}: BlockContentProps): ReactElement {
  return (
    <>
      {showHead ? (
        <div className={blockStyles.head}>
          <SectionHead labelRender={labelRender} {...head} />
        </div>
      ) : null}
      {scope || filters ? (
        <div className={blockStyles.scope}>
          {scope ? <Tag icon="target">{scope}</Tag> : null}
          {filters ? <Tag icon="funnel-simple">{filters}</Tag> : null}
        </div>
      ) : null}
      {subLine ? <div className={blockStyles.subLine}>{subLine}</div> : null}
      {description ? <p className={blockStyles.description}>{description}</p> : null}
      {loading ? <BlockSkeleton kind={skeleton} count={skeletonCount} /> : children}
      {footer && !loading ? (
        <div className={blockStyles.footer}>
          <Link {...footer} />
        </div>
      ) : null}
    </>
  );
}

export type BlockVariant = NonNullable<CardProps['variant']>;

/** The wording of the Card style choice. `edit` names the pencil when the block has no `menu`. */
export type BlockStyleLabels = { edit: string; cardStyle: string } & Record<BlockVariant, string>;

export type BlockProps = BlockContentProps & {
  /** `open` has no surface, `panel` is raised and `tray` is inset. Each place has its default. */
  variant?: BlockVariant;
  /**
   * Lets the person pick the card style: a Card style choice in the pencil's menu, after the rows
   * of `menu`. The caller holds the choice and passes it back as `variant`.
   */
  onVariantChange?: (variant: BlockVariant) => void;
  /** Needed with `onVariantChange`. */
  styleLabels?: BlockStyleLabels;
};

const VARIANTS: readonly BlockVariant[] = ['open', 'panel', 'tray'];

/**
 * One block of a page or the dashboard: a head, what explains it, the content and a footer link, in
 * a Card. It takes the width its grid gives it, and the footer keeps to the bottom when the grid
 * makes it taller than its content. `menu` is a pencil at the end of the head; a `quiet` one shows
 * while the block is hovered or holds the focus.
 */
export function Block({
  variant = 'open',
  onVariantChange,
  styleLabels,
  menu,
  ...content
}: BlockProps): ReactElement {
  const withStyle: BlockContentProps['menu'] =
    onVariantChange && styleLabels
      ? {
          quiet: true,
          label: styleLabels.edit,
          ...menu,
          items: [
            ...(menu?.items ?? []),
            {
              type: 'radio',
              label: styleLabels.cardStyle,
              value: variant,
              onValueChange: value => onVariantChange(value as BlockVariant),
              options: VARIANTS.map(value => ({ value, label: styleLabels[value] })),
            },
          ],
        }
      : menu;
  return (
    <Card
      variant={variant}
      render={
        <section
          className={revealScope}
          aria-label={content.label}
          aria-busy={content.loading || undefined}
        />
      }
    >
      <BlockContent {...content} menu={withStyle} />
    </Card>
  );
}
