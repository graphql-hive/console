import { useId, type ReactElement, type ReactNode } from 'react';
import {
  Banner,
  Field,
  Input,
  RadioGroup,
  Row,
  Stack,
  Tag,
  type FormAction,
} from '@graphql-hive/honeycomb-primitives';
import { fieldStyles } from '@graphql-hive/honeycomb-primitives/components/primitives/field/field.css';
import { BlockSkeleton } from '../../blocks/block/block-skeleton';
import { PriceTable, type PriceTableProps } from '../../blocks/subscription/price-table';
import { Form } from '../form/form';
import { CardField, type CardFieldProps } from './card-field';
import { VolumeSlider, type VolumeSliderProps } from './volume-slider';
import { manageSubscriptionStyles as styles } from './manage-subscription-form.css';

export type PlanOption = {
  value: string;
  /** "Pro". */
  name: string;
  /** "$10", "Free" or "Custom". */
  price: string;
  /** Up to two lines under the price: what it is charged for, then who the plan is for. */
  notes: readonly string[];
  features: readonly string[];
  disabled?: boolean;
};

type TextField = {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  /** The field was left, which is when the app reads it. */
  onBlur?: () => void;
  placeholder?: string;
  /** Why it was turned down. */
  error?: ReactNode;
};

export type ManageSubscriptionFormProps = {
  /** `loading` stands in for the plans until the subscription is known. */
  state?: 'ready' | 'loading';
  /** Said over the plans, such as a contract that can't be changed here. */
  notice?: ReactNode;
  plan: {
    label: string;
    value: string | undefined;
    onValueChange: (value: string) => void;
    options: readonly PlanOption[];
    /** The plan the organization is on, marked with `labels.current`. */
    current?: string;
    /** One line under the plans, such as what to pick next. */
    help?: ReactNode;
    /** What picking this plan takes away, said before anything is sent. */
    warning?: ReactNode;
  };
  /** The reserved volume, for a plan that has one. */
  volume?: Omit<VolumeSliderProps, 'label'> & {
    label: string;
    help?: ReactNode;
    /** The same volume as text, for a value between the slider's stops: "25M". */
    field: TextField;
    /** What this volume means against this month's usage. */
    warning?: ReactNode;
  };
  /** What the choice costs: a sentence, a price table, or both. */
  summary?: {
    label: string;
    text?: ReactNode;
    table?: Pick<PriceTableProps, 'rows' | 'total'>;
    help?: ReactNode;
  };
  /** What a first paid plan needs: an optional discount code and a card. */
  payment?: { discount: TextField; card: CardFieldProps };
  /** Cancel first, then the one that submits. Left out for a plan with nothing to send. */
  actions?: readonly FormAction[];
  labels: Omit<PriceTableProps['labels'], 'table'> & {
    /** The tag on the plan the organization is on: "Current plan". */
    current: string;
  };
  onSubmit: () => void;
};

function PlanDetails({ price, notes, features }: PlanOption): ReactElement {
  return (
    <Stack gap={3} render={<span />}>
      <Stack gap={0.5} render={<span />}>
        <span className={styles.priceValue}>{price}</span>
        {notes.map(note => (
          <span key={note} className={styles.priceNote}>
            {note}
          </span>
        ))}
      </Stack>
      <span className={styles.rule} />
      <Stack gap={1.5} render={<span />}>
        {features.map(feature => (
          <span key={feature} className={styles.feature}>
            {feature}
          </span>
        ))}
      </Stack>
    </Stack>
  );
}

/**
 * Figma's ManageSubscriptionForm: a plan, the volume it reserves, what that costs and, for a first
 * paid plan, a card. The app decides which parts a choice needs and passes only those.
 */
export function ManageSubscriptionForm({
  state = 'ready',
  notice,
  plan,
  volume,
  summary,
  payment,
  actions,
  labels,
  onSubmit,
}: ManageSubscriptionFormProps): ReactElement {
  const id = useId();
  const planId = `${id}-plan`;
  const volumeId = `${id}-volume`;
  const summaryId = `${id}-summary`;

  if (state === 'loading') {
    return (
      <div aria-busy>
        <BlockSkeleton kind="rows" />
      </div>
    );
  }

  return (
    <Form onSubmit={onSubmit} actions={actions}>
      <Stack gap={7}>
        {notice ? <Banner tone="info">{notice}</Banner> : null}
        <Stack gap={1.5}>
          <span id={planId} className={fieldStyles.label}>
            {plan.label}
          </span>
          <RadioGroup
            kind="card"
            direction="row"
            aria-labelledby={planId}
            value={plan.value}
            onValueChange={plan.onValueChange}
            options={plan.options.map(option => ({
              value: option.value,
              label: option.name,
              disabled: option.disabled,
              tag: option.value === plan.current ? <Tag>{labels.current}</Tag> : undefined,
              content: <PlanDetails {...option} />,
            }))}
          />
          {plan.help ? <span className={fieldStyles.help}>{plan.help}</span> : null}
        </Stack>
        {plan.warning ? <Banner tone="warning">{plan.warning}</Banner> : null}
        {volume ? (
          <Row gap={4} align="start">
            <div className={styles.volumeSlider}>
              <Stack gap={1.5}>
                <span id={volumeId} className={fieldStyles.label}>
                  {volume.label}
                </span>
                <VolumeSlider
                  label={volume.label}
                  value={volume.value}
                  onValueChange={volume.onValueChange}
                  min={volume.min}
                  max={volume.max}
                  ticks={volume.ticks}
                  valueText={volume.valueText}
                  readOnly={volume.readOnly}
                />
                {volume.help ? <span className={fieldStyles.help}>{volume.help}</span> : null}
              </Stack>
            </div>
            <div className={styles.volumeField}>
              <Field label={volume.field.label} error={volume.field.error}>
                <Input
                  inputMode="numeric"
                  spellCheck={false}
                  readOnly={volume.readOnly}
                  value={volume.field.value}
                  placeholder={volume.field.placeholder}
                  onChange={event => volume.field.onValueChange(event.currentTarget.value)}
                  onBlur={volume.field.onBlur}
                />
              </Field>
            </div>
          </Row>
        ) : null}
        {volume?.warning ? <Banner tone="warning">{volume.warning}</Banner> : null}
        {summary ? (
          <Stack gap={1.5} render={<section aria-labelledby={summaryId} />}>
            <span id={summaryId} className={fieldStyles.label}>
              {summary.label}
            </span>
            {summary.text ? <p className={styles.summaryText}>{summary.text}</p> : null}
            {summary.table ? (
              <PriceTable {...summary.table} labels={{ ...labels, table: summary.label }} />
            ) : null}
            {summary.help ? <span className={fieldStyles.help}>{summary.help}</span> : null}
          </Stack>
        ) : null}
        {payment ? (
          <Stack gap={6}>
            <div className={styles.discount}>
              <Field label={payment.discount.label} error={payment.discount.error}>
                <Input
                  spellCheck={false}
                  autoComplete="off"
                  value={payment.discount.value}
                  placeholder={payment.discount.placeholder}
                  onChange={event => payment.discount.onValueChange(event.currentTarget.value)}
                  onBlur={payment.discount.onBlur}
                />
              </Field>
            </div>
            <CardField {...payment.card} />
          </Stack>
        ) : null}
      </Stack>
    </Form>
  );
}
