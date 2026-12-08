import type { ReactElement, ReactNode } from 'react';
import { Accordion as BaseAccordion } from '@base-ui/react/accordion';
import { Icon } from '../../foundations/icon/icon';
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
};

export type AccordionProps = {
  /** The groups, top to bottom. */
  items: readonly AccordionEntry[];
  /** The `value` of every open group. */
  value: readonly string[];
  onValueChange: (value: string[]) => void;
  /** Whether several groups can be open at once. On by default. */
  multiple?: boolean;
};

function AccordionItem({ value, title, meta, content, disabled }: AccordionEntry): ReactElement {
  return (
    <BaseAccordion.Item value={value} disabled={disabled} className={accordionStyles.item}>
      <BaseAccordion.Header className={accordionStyles.header}>
        <BaseAccordion.Trigger className={accordionStyles.trigger}>
          <span className={accordionStyles.caret}>
            <Icon name="caret-right" />
          </span>
          <span className={accordionStyles.title}>{title}</span>
          {meta === undefined ? null : <span className={accordionStyles.meta}>{meta}</span>}
        </BaseAccordion.Trigger>
      </BaseAccordion.Header>
      <BaseAccordion.Panel className={accordionStyles.panel}>
        <div className={accordionStyles.content}>{content}</div>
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
}: AccordionProps): ReactElement {
  return (
    <BaseAccordion.Root<string>
      className={accordionStyles.root}
      value={[...value]}
      onValueChange={next => onValueChange(next)}
      multiple={multiple}
    >
      {items.map(item => (
        <AccordionItem key={item.value} {...item} />
      ))}
    </BaseAccordion.Root>
  );
}
