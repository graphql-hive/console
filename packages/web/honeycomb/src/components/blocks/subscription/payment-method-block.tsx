import type { ReactElement, ReactNode } from 'react';
import {
  ActionLink,
  Banner,
  Button,
  Icon,
  type ButtonAction,
  type LinkAction,
} from '@graphql-hive/honeycomb-primitives';
import { Block, type BlockProps } from '../block/block';
import { subscriptionStyles as styles } from './subscription.css';

export type PaymentMethodBlockProps = Pick<
  BlockProps,
  'variant' | 'onVariantChange' | 'styleLabels'
> & {
  state?: 'card' | 'loading';
  /** The card on file: "Visa ending 4242" and "Expires 08/2028". */
  card?: { name: ReactNode; expires: ReactNode };
  /** The way to the billing email, address and Tax ID, which stay with the payment provider. */
  billingLink?: LinkAction;
  /** Change payment method. Disabled for someone who can't, with `why`. */
  change: ButtonAction;
  /** Under a disabled button: the permission it needs. */
  why?: ReactNode;
  /** The last payment on this card was rejected: what to do about it. */
  rejected?: ReactNode;
  labels: {
    /** The block's name: "Payment method". */
    title: string;
  };
};

/**
 * Figma's Payment method block, a tray on the Subscription page: the card the organization pays
 * with and the way to change it. A rejected payment is said here, beside the card.
 */
export function PaymentMethodBlock({
  state = 'card',
  card,
  billingLink,
  change: { label, variant: changeVariant = 'secondary', ...change },
  why,
  rejected,
  labels,
  variant = 'tray',
  ...style
}: PaymentMethodBlockProps): ReactElement {
  return (
    <Block
      {...style}
      variant={variant}
      label={labels.title}
      loading={state === 'loading'}
      skeleton="stat"
    >
      <div className={styles.payment}>
        <div className={styles.paymentRow}>
          <div className={styles.card}>
            <Icon name="credit-card" size={16} />
            <div className={styles.cardText}>
              <span className={styles.cardName}>{card?.name}</span>
              <span className={styles.cardExpiry}>{card?.expires}</span>
            </div>
          </div>
          <div className={styles.paymentActions}>
            {billingLink ? <ActionLink kind="external" action={billingLink} /> : null}
            <Button {...change} size="sm" variant={changeVariant}>
              {label}
            </Button>
          </div>
        </div>
        {why ? <p className={styles.why}>{why}</p> : null}
        {rejected ? <Banner tone="danger">{rejected}</Banner> : null}
      </div>
    </Block>
  );
}
