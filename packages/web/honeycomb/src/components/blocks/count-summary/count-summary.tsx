import type { ReactElement, ReactNode } from 'react';
import { countSummaryStyles } from './count-summary.css';

export type CountSummaryProps = {
  /** `inline` sets the count beside the sentence, for a half-width block. `stacked` sets it above, for a narrow one. */
  layout?: 'inline' | 'stacked';
  /** How many there are: "18". */
  count: ReactNode;
  /** The sentence the count starts: "fields haven’t been queried by any client in 30 days." */
  children: ReactNode;
  /** A few of the things counted, by name. */
  examples?: readonly string[];
  /** After the examples, how many more there are: "+15 more". */
  more?: ReactNode;
};

/** A count read as the start of a sentence, with a few examples of what was counted. */
export function CountSummary({
  layout = 'inline',
  count,
  children,
  examples,
  more,
}: CountSummaryProps): ReactElement {
  return (
    <div className={countSummaryStyles.root[layout]}>
      <span className={countSummaryStyles.count}>{count}</span>
      <div className={countSummaryStyles.body}>
        <p className={countSummaryStyles.sentence}>{children}</p>
        {examples?.length || more ? (
          <ul className={countSummaryStyles.examples}>
            {examples?.map(example => (
              <li key={example} className={countSummaryStyles.example}>
                {example}
              </li>
            ))}
            {more ? <li className={countSummaryStyles.more}>{more}</li> : null}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
