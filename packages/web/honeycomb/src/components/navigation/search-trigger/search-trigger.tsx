import { forwardRef, useRef, type ReactNode } from 'react';
import { Button as BaseButton } from '@base-ui/react/button';
import { useShortcut } from '../../../hooks/use-shortcut';
import { Icon } from '../../foundations/icon/icon';
import { KeyCombo } from '../../primitives/kbd/kbd';
import { searchTriggerStyles } from './search-trigger.css';

export type SearchTriggerProps = Omit<BaseButton.Props, 'className' | 'style' | 'children'> & {
  /** The keys that press the trigger from anywhere on the page, shown at its end. */
  keys?: readonly string[];
  /** What searching here does, such as "Search or jump to…". */
  children: ReactNode;
};

/** A button that looks like a search field and opens the command menu. It fills its container. */
export const SearchTrigger = forwardRef<HTMLElement, SearchTriggerProps>(function SearchTrigger(
  { keys, children, ...rest },
  ref,
) {
  const element = useRef<HTMLElement | null>(null);
  useShortcut(keys, () => element.current?.click());

  return (
    <BaseButton
      ref={node => {
        element.current = node;
        if (typeof ref === 'function') {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      }}
      {...rest}
      className={searchTriggerStyles.trigger}
    >
      <Icon name="magnifying-glass" />
      <span className={searchTriggerStyles.label}>{children}</span>
      {keys ? <KeyCombo keys={keys} /> : null}
    </BaseButton>
  );
});
