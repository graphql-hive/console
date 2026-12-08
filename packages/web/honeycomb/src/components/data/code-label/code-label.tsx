import type { ReactElement, ReactNode } from 'react';
import { Icon, type IconName } from '../../foundations/icon/icon';
import { codeLabelStyles } from './code-label.css';

export type CodeLabelTone = 'neutral' | 'warning' | 'danger' | 'success' | 'info';

export type CodeLabelProps = {
  /** `neutral` for a name, such as a subgraph. The others say a state, and carry a dot. */
  tone?: CodeLabelTone;
  /** A 12px icon before the label. Every subgraph name uses `package`. */
  icon?: IconName;
  /** On for every tone but `neutral`. Turn it off for a state that needs no dot, such as deprecated. */
  dot?: boolean;
  /** Cuts a long label with an ellipsis at 112px, about 15 characters. */
  truncate?: boolean;
  /** A second label joined to this one as one box, such as deprecated and its verdict. */
  pair?: { tone?: CodeLabelTone; dot?: boolean; label: ReactNode };
  children: ReactNode;
};

type HalfProps = Pick<CodeLabelProps, 'icon' | 'dot' | 'truncate' | 'children'> & {
  tone: CodeLabelTone;
  join: 'none' | 'left' | 'right';
};

function Half({ tone, icon, dot = tone !== 'neutral', truncate, join, children }: HalfProps) {
  return (
    <span className={codeLabelStyles.label({ tone, join })}>
      {icon ? <Icon name={icon} size={12} /> : null}
      {dot ? <span className={codeLabelStyles.dot[tone]} /> : null}
      <span className={truncate ? codeLabelStyles.truncated : codeLabelStyles.text}>
        {children}
      </span>
    </span>
  );
}

/** A small label in the code font, for names and states in schema tables. */
export function CodeLabel({
  tone = 'neutral',
  icon,
  dot,
  truncate = false,
  pair,
  children,
}: CodeLabelProps): ReactElement {
  if (!pair) {
    return (
      <Half tone={tone} icon={icon} dot={dot} truncate={truncate} join="none">
        {children}
      </Half>
    );
  }

  return (
    <span className={codeLabelStyles.pair}>
      <Half tone={tone} icon={icon} dot={dot} truncate={truncate} join="left">
        {children}
      </Half>
      <Half tone={pair.tone ?? 'neutral'} dot={pair.dot} truncate={truncate} join="right">
        {pair.label}
      </Half>
    </span>
  );
}
