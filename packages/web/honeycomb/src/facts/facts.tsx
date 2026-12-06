import type { ReactElement, ReactNode } from 'react';
import { Status, type StatusProps } from '../status/status';
import { factsStyles } from './facts.css';

export type FactEntry = {
  label: ReactNode;
  value: ReactNode;
} & (
  | {
      /** `code` sets the value in the mono face, for a hash or an id. */
      kind?: 'text' | 'code';
    }
  | {
      /** `status` draws the value as a Status, a dot and a word. */
      kind: 'status';
      tone?: StatusProps['tone'];
    }
);

export type FactsProps = {
  /** The facts, top to bottom. */
  items: readonly FactEntry[];
};

/** A list of facts about one thing, usually in a tray: each a label and its value at the end. */
export function Facts({ items }: FactsProps): ReactElement {
  return (
    <dl className={factsStyles.facts}>
      {items.map((fact, index) => {
        const face = fact.kind === 'code' ? factsStyles.value.code : factsStyles.value.text;
        return (
          <div key={index} className={factsStyles.row}>
            <dt className={factsStyles.label}>{fact.label}</dt>
            <dd className={face}>
              {fact.kind === 'status' ? <Status tone={fact.tone}>{fact.value}</Status> : fact.value}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
