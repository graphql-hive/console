import { Button, type ButtonProps } from '@graphql-hive/honeycomb-primitives';
import { askRowStyles as styles } from './ask-row.css';

export type AskRowProps = {
  /** What the row asks: "Delete compare?". */
  question: string;
  /** Called on Escape. The first answer should do the same. */
  onCancel: () => void;
  /** The answers, the one that changes nothing first. It takes the focus. */
  answers: readonly { label: string; variant?: ButtonProps['variant']; onClick: () => void }[];
};

/**
 * A list row while it asks before something is lost: the question and its answers in the row's
 * place, so nothing opens over the list.
 */
export const AskRow = ({ question, onCancel, answers }: AskRowProps) => (
  // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
  <div
    role="group"
    aria-label={question}
    className={styles.row}
    onKeyDown={event => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      onCancel();
    }}
  >
    <span className={styles.question}>{question}</span>
    {answers.map(({ label, variant = 'ghost', onClick }, index) => (
      // eslint-disable-next-line jsx-a11y/no-autofocus
      <Button key={label} variant={variant} size="sm" autoFocus={index === 0} onClick={onClick}>
        {label}
      </Button>
    ))}
  </div>
);
