import type { ReactElement, ReactNode } from 'react';
import { useRender } from '@base-ui/react/use-render';
import { Count } from '../count/count';
import { Link, type LinkProps } from '../link/link';
import { sectionHeadStyles } from './section-head.css';

export type SectionHeadProps = {
  label: string;
  /** The element the label renders as, a `span` by default. Pass a heading: `labelRender={<h2 />}`. */
  labelRender?: useRender.RenderProp;
  /** How many things the section holds, in a chip after the label. */
  count?: ReactNode;
  /** The line that fills the row after the label. On by default. */
  rule?: boolean;
  /** Quiet text at the end, such as "last 7 days". */
  meta?: ReactNode;
  /** A link at the end, such as View all. */
  link?: LinkProps;
  /** A segmented control or a picker at the end. Leave 8px under a head that has one. */
  control?: ReactNode;
};

/** The head of a section, a menu or a block: an overline label, a rule, and what sits at the end. */
export function SectionHead({
  label,
  labelRender,
  count,
  rule = true,
  meta,
  link,
  control,
}: SectionHeadProps): ReactElement {
  const text = useRender({
    defaultTagName: 'span',
    render: labelRender,
    props: { className: sectionHeadStyles.label, children: label },
  });

  return (
    <div className={sectionHeadStyles.head}>
      <div className={sectionHeadStyles.lead}>
        {text}
        {count === undefined ? null : <Count>{count}</Count>}
      </div>
      {rule ? <span className={sectionHeadStyles.rule} /> : null}
      {meta ? <span className={sectionHeadStyles.meta}>{meta}</span> : null}
      {link ? <Link {...link} /> : null}
      {control ? <div className={sectionHeadStyles.control}>{control}</div> : null}
    </div>
  );
}

export type PageSectionHeadProps = Pick<SectionHeadProps, 'label' | 'link'>;

/** The head of a section of a page: the label is the section's heading, with a rule and a link. */
export function PageSectionHead({ label, link }: PageSectionHeadProps): ReactElement {
  return <SectionHead label={label} labelRender={<h2 />} link={link} />;
}
