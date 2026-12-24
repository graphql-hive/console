import type { ReactElement, ReactNode } from 'react';
import { useRender } from '@base-ui/react/use-render';
import { Menu, type MenuItems } from '../../floating/menu/menu';
import { Button } from '../button/button';
import { Count } from '../count/count';
import { Link, type LinkProps } from '../link/link';
import { sectionHeadStyles } from './section-head.css';

/** A menu behind an icon button in the head. */
export type SectionHeadMenu = {
  /** Names the button for assistive technology: "Edit block" or "More actions". */
  label: string;
  /** The menu's rows. */
  items: MenuItems;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Keeps the button in the page but out of sight and out of reach, so it fades in and out. */
  hidden?: boolean;
  /**
   * In a block, shows the button only while the block is hovered, holds the focus or has the menu
   * open. It slides in from the end. Always shown where there is no hover.
   */
  quiet?: boolean;
};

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
  /** A pencil at the end that opens a menu. */
  menu?: SectionHeadMenu;
};

function HeadMenu({ menu }: { menu: SectionHeadMenu }): ReactElement {
  return (
    <span
      className={sectionHeadStyles.button}
      {...(menu.hidden ? { 'data-hidden': '' } : {})}
      {...(menu.quiet ? { 'data-quiet': '' } : {})}
    >
      <Menu
        align="end"
        open={menu.open}
        onOpenChange={menu.onOpenChange}
        items={menu.items}
        trigger={
          <Button iconOnly variant="ghost" size="xs" icon="pencil-simple" label={menu.label} />
        }
      />
    </span>
  );
}

/** The head of a section, a menu or a block: an overline label, a rule, and what sits at the end. */
export function SectionHead({
  label,
  labelRender,
  count,
  rule = true,
  meta,
  link,
  control,
  menu,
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
      {menu ? <HeadMenu menu={menu} /> : null}
    </div>
  );
}

export type PageSectionHeadProps = Pick<SectionHeadProps, 'label' | 'link'>;

/** The head of a section of a page: the label is the section's heading, with a rule and a link. */
export function PageSectionHead({ label, link }: PageSectionHeadProps): ReactElement {
  return <SectionHead label={label} labelRender={<h2 />} link={link} />;
}
