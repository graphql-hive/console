import type { ReactElement, ReactNode } from 'react';
import { stepsStyles } from './steps.css';

export type StepEntry = {
  /** The step's name, a word or two. Its number is added in front. */
  label: ReactNode;
};

export type StepsProps = {
  /** Names the list for assistive technology, such as "Progress". */
  label: string;
  /** Two to four steps, in order. */
  steps: readonly StepEntry[];
  /** The step the person is on, counted from 0. Earlier steps read as done. */
  current: number;
};

type StepsItemProps = StepEntry & { index: number; current: number };

function StepsItem({ label, index, current }: StepsItemProps): ReactElement {
  const state = index === current ? 'current' : index < current ? 'done' : 'upcoming';
  return (
    <li
      className={stepsStyles.step}
      data-state={state}
      aria-current={state === 'current' ? 'step' : undefined}
    >
      <span className={stepsStyles.bar} />
      <span className={stepsStyles.label}>
        <span>{index + 1}</span>
        <span className={stepsStyles.name}>{label}</span>
      </span>
    </li>
  );
}

/** Where the person is in a form that takes several steps. It shows progress and is not pressed. */
export function Steps({ label, steps, current }: StepsProps): ReactElement {
  return (
    <ol aria-label={label} className={stepsStyles.steps}>
      {steps.map((step, index) => (
        <StepsItem key={index} index={index} current={current} {...step} />
      ))}
    </ol>
  );
}
