import type { ReactElement, ReactNode } from 'react';
import { Card, type CardProps } from '../../primitives/card/card';
import { Link, type LinkProps } from '../../primitives/link/link';
import { SectionHead, type SectionHeadProps } from '../../primitives/section-head/section-head';
import { Tag } from '../../primitives/tag/tag';
import { BlockSkeleton, type BlockSkeletonKind } from './block-skeleton';
import { revealScope } from '../../primitives/section-head/section-head.css';
import { blockStyles } from './block.css';

export type BlockContentProps = Pick<
  SectionHeadProps,
  'label' | 'labelRender' | 'count' | 'meta' | 'link' | 'control' | 'menu'
> & {
  /** Where the block reads from when that isn't the page it is on: "graphql-hive / production". */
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
  /** A link under the content, such as All activity. */
  footer?: LinkProps;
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
  footer,
  children,
  labelRender = <h2 />,
  ...head
}: BlockContentProps): ReactElement {
  return (
    <>
      <div className={blockStyles.head}>
        <SectionHead labelRender={labelRender} {...head} />
      </div>
      {scope || filters ? (
        <div className={blockStyles.scope}>
          {scope ? <Tag icon="target">{scope}</Tag> : null}
          {filters ? <Tag icon="funnel-simple">{filters}</Tag> : null}
        </div>
      ) : null}
      {subLine ? <div className={blockStyles.subLine}>{subLine}</div> : null}
      {description ? <p className={blockStyles.description}>{description}</p> : null}
      {loading ? <BlockSkeleton kind={skeleton} /> : children}
      {footer && !loading ? (
        <div className={blockStyles.footer}>
          <Link {...footer} />
        </div>
      ) : null}
    </>
  );
}

export type BlockProps = BlockContentProps & {
  /** `open` has no surface, `panel` is raised and `tray` is inset. Each place has its default. */
  variant?: CardProps['variant'];
};

/**
 * One block of a page or the dashboard: a head, what explains it, the content and a footer link, in
 * a Card. It takes the width its grid gives it, and the footer keeps to the bottom when the grid
 * makes it taller than its content. `menu` is a pencil at the end of the head; a `quiet` one shows
 * while the block is hovered or holds the focus.
 */
export function Block({ variant = 'open', ...content }: BlockProps): ReactElement {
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
      <BlockContent {...content} />
    </Card>
  );
}
