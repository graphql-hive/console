import { useId, type ReactElement, type ReactNode } from 'react';
import { Card } from '@graphql-hive/honeycomb-primitives';
import { manageSubscriptionStyles as styles } from './manage-subscription-form.css';

export type CardFieldProps = {
  /** "Card". */
  label: ReactNode;
  /** Who holds the details, at the end of the label's line: "Secured by Stripe". */
  secured?: ReactNode;
  /** One line under the field that says where the details go. */
  help?: ReactNode;
  /** Replaces the help line: why the payment provider didn't accept the card. */
  error?: ReactNode;
  /**
   * The field itself, which is the payment provider's own element: honeycomb never draws or reads
   * a card number. Label it with the `labelId` and describe it with the `helpId` it is given.
   */
  children: (ids: { labelId: string; helpId: string }) => ReactNode;
};

/**
 * Figma's Card field: the one place a card is typed, on a raised surface of its own, apart from
 * Hive's fields. It is a frame around the payment provider's element.
 */
export function CardField({ label, secured, help, error, children }: CardFieldProps): ReactElement {
  const id = useId();
  const labelId = `${id}-label`;
  const helpId = `${id}-help`;
  return (
    <Card variant="panel">
      <div className={styles.cardBody}>
        <div className={styles.cardHead}>
          <span id={labelId} className={styles.cardLabel}>
            {label}
          </span>
          {secured ? <span className={styles.cardSecured}>{secured}</span> : null}
        </div>
        <div className={styles.cardControl}>
          {children({ labelId, helpId })}
          {error ? (
            <span id={helpId} role="alert" className={styles.cardError}>
              {error}
            </span>
          ) : help ? (
            <span id={helpId} className={styles.cardHelp}>
              {help}
            </span>
          ) : null}
        </div>
      </div>
    </Card>
  );
}
