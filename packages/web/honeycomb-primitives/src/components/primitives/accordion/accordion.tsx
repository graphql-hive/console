import type { ReactElement, ReactNode } from 'react';
import { Accordion as BaseAccordion } from '@base-ui/react/accordion';
import { Icon, type IconName } from '../../foundations/icon/icon';
import { Button } from '../button/button';
import { accordionStyles } from './accordion.css';

export type AccordionEntry = {
  /** Identifies the group in `value`. */
  value: string;
  title: ReactNode;
  /** Quiet text at the end of the head, such as "0 of 2 allowed". */
  meta?: ReactNode;
  /** What the group shows when open: SettingRows or any other rows. */
  content: ReactNode;
  disabled?: boolean;
  /** Icon buttons at the end of the head, beside the part that opens the group: add a row, remove the group. */
  actions?: readonly AccordionAction[];
  /**
   * Gives the head the alternate row background, edge to edge however deep the group is nested.
   * For a dense tree whose rows alternate; the caller says which heads fall on an alternate row.
   */
  striped?: boolean;
};

export type AccordionAction = { icon: IconName; label: string; onClick: () => void };

export type AccordionProps = {
  /** The groups, top to bottom. */
  items: readonly AccordionEntry[];
  /** The `value` of every open group. */
  value: readonly string[];
  onValueChange: (value: string[]) => void;
  /** Whether several groups can be open at once. On by default. */
  multiple?: boolean;
  /**
   * `dense` is for a tree inside a small surface, such as a form in a popover: short heads, a small
   * caret, no rules between groups, and content indented by one level so groups can nest. Content
   * rows bring their own inline padding to match the heads.
   */
  density?: 'default' | 'dense';
};

type Density = NonNullable<AccordionProps['density']>;

type AccordionItemProps = AccordionEntry & { density: Density };

function AccordionItem({
  density,
  value,
  title,
  meta,
  content,
  disabled,
  actions,
  striped = false,
}: AccordionItemProps): ReactElement {
  return (
    <BaseAccordion.Item value={value} disabled={disabled} className={accordionStyles.item[density]}>
      <BaseAccordion.Header
        className={accordionStyles.header[density]}
        {...(striped ? { 'data-striped': '' } : {})}
      >
        <BaseAccordion.Trigger className={accordionStyles.trigger[density]}>
          <span className={accordionStyles.caret[density]}>
            <Icon name="caret-right" size={density === 'dense' ? 12 : 16} />
          </span>
          <span className={accordionStyles.title}>{title}</span>
          {meta === undefined ? null : <span className={accordionStyles.meta}>{meta}</span>}
        </BaseAccordion.Trigger>
        {actions?.map(action => (
          <Button
            key={action.label}
            iconOnly
            variant="ghost"
            size="xs"
            icon={action.icon}
            label={action.label}
            disabled={disabled}
            onClick={action.onClick}
          />
        ))}
      </BaseAccordion.Header>
      <BaseAccordion.Panel className={accordionStyles.panel[density]}>
        <div className={accordionStyles.content[density]}>{content}</div>
      </BaseAccordion.Panel>
    </BaseAccordion.Item>
  );
}

/** A stack of collapsible groups, each with a caret, a title and an optional meta. */
export function Accordion({
  items,
  value,
  onValueChange,
  multiple = true,
  density = 'default',
}: AccordionProps): ReactElement {
  return (
    <BaseAccordion.Root<string>
      className={accordionStyles.root[density]}
      value={[...value]}
      onValueChange={next => onValueChange(next)}
      multiple={multiple}
    >
      {items.map(item => (
        <AccordionItem key={item.value} density={density} {...item} />
      ))}
    </BaseAccordion.Root>
  );
}
