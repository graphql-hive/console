import type { ReactElement, ReactNode, Ref } from 'react';
import { Icon, type IconName } from '../../foundations/icon/icon';
import { ActionLink, type LinkAction, type LinkKind } from '../../primitives/link/link';
import { blockMessageStyles } from './block-message.css';

export type BlockMessageKind = 'empty' | 'error' | 'no-access' | 'unavailable';

export type BlockMessageProps = {
  /**
   * `empty` has nothing to show yet, `error` couldn't load, `no-access` is hidden from this
   * person, and `unavailable` can't work here at all.
   */
  kind?: BlockMessageKind;
  /** `s` is a quieter note beside content that still shows, such as above a table. */
  size?: 'm' | 's';
  /** `empty` has no icon unless this is on. The other kinds always have theirs. */
  icon?: boolean;
  /** One link under the sentence: the way forward. `kind` is `internal` unless given. */
  action?: LinkAction & { kind?: Extract<LinkKind, 'internal' | 'external' | 'add'> };
  /** Reaches the action's element, to move focus to it. */
  actionRef?: Ref<HTMLElement>;
  /** One or two plain sentences. */
  children: ReactNode;
};

const icons: Record<BlockMessageKind, IconName> = {
  empty: 'check-circle',
  error: 'warning',
  'no-access': 'eye-slash',
  unavailable: 'x-circle',
};

/** What a block says in place of its content: a sentence in the voice face and one way forward. */
export function BlockMessage({
  kind = 'empty',
  size = 'm',
  icon = kind !== 'empty',
  action,
  actionRef,
  children,
}: BlockMessageProps): ReactElement {
  return (
    <div className={blockMessageStyles.message} role={kind === 'error' ? 'alert' : 'status'}>
      {icon ? (
        <span className={blockMessageStyles.icon[size]} data-kind={kind}>
          <Icon name={icons[kind]} />
        </span>
      ) : null}
      <div className={blockMessageStyles.text[size]}>
        <p className={blockMessageStyles.body[size]}>{children}</p>
        {action ? <ActionLink ref={actionRef} kind={action.kind} action={action} /> : null}
      </div>
    </div>
  );
}
