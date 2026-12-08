import type { ReactElement, ReactNode } from 'react';
import { useRender } from '@base-ui/react/use-render';
import { Button } from '../button/button';
import { Count } from '../count/count';
import type { IconName } from '../icon/icon';
import { Link, type LinkProps } from '../link/link';
import { Menu, type MenuItems } from '../menu/menu';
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
  /** A pencil right after the label that opens a menu, for a block that can be changed. */
  edit?: SectionHeadMenu;
  /** A ⋯ button at the end that opens a menu. */
  menu?: SectionHeadMenu;
};

type HeadMenuProps = {
  icon: IconName;
  menu: SectionHeadMenu;
  align: 'start' | 'end';
  edit?: boolean;
};

function HeadMenu({ icon, menu, align, edit = false }: HeadMenuProps): ReactElement {
  return (
    <span
      className={edit ? sectionHeadStyles.edit : sectionHeadStyles.button}
      {...(menu.hidden ? { 'data-hidden': '' } : {})}
    >
      <Menu
        align={align}
        open={menu.open}
        onOpenChange={menu.onOpenChange}
        items={menu.items}
        trigger={<Button iconOnly variant="ghost" size="xs" icon={icon} label={menu.label} />}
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
  edit,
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
        {edit ? <HeadMenu icon="pencil-simple" menu={edit} align="start" edit /> : null}
      </div>
      {rule ? <span className={sectionHeadStyles.rule} /> : null}
      {meta ? <span className={sectionHeadStyles.meta}>{meta}</span> : null}
      {link ? <Link {...link} /> : null}
      {control ? <div className={sectionHeadStyles.control}>{control}</div> : null}
      {menu ? <HeadMenu icon="dots-three" menu={menu} align="end" /> : null}
    </div>
  );
}

export type PageSectionHeadProps = Pick<SectionHeadProps, 'label' | 'link'>;

/** The head of a section of a page: the label is the section's heading, with a rule and a link. */
export function PageSectionHead({ label, link }: PageSectionHeadProps): ReactElement {
  return <SectionHead label={label} labelRender={<h2 />} link={link} />;
}
