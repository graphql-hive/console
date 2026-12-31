import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  formatVolume,
  subscription,
  volumeRange,
  volumeTicks,
} from '../../../fixtures/subscription';
import {
  manageSubscriptionPresets,
  useCardField,
  useManageSubscriptionForm,
  type ManageSubscriptionPreset,
} from '../../../fixtures/use-manage-subscription-form';
import { CardField } from './card-field';
import { ManageSubscriptionForm } from './manage-subscription-form';
import { PaymentMethodForm } from './payment-method-form';
import { VolumeSlider } from './volume-slider';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Forms/ManageSubscriptionForm';

const text = subscription;
const column = { width: '47.5rem' } as const;

function Held({ preset }: { preset: ManageSubscriptionPreset }): ReactElement {
  const { form } = useManageSubscriptionForm({
    preset,
    onCancel: () => {},
    onUpgraded: () => {},
    onUpgradeFailed: () => {},
    onVolumeUpdated: () => {},
    onDowngraded: () => {},
    onContact: () => {},
  });
  return <ManageSubscriptionForm {...form} />;
}

/**
 * Figma's ManageSubscriptionForm in each of its states. Pick a plan, drag the slider or type a
 * volume: the summary and the buttons follow. The card field is a stand-in for Stripe's.
 */
export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: manageSubscriptionPresets, default: 'upgrade to pro' },
  }),
  render: ({ state }) => (
    <div className={foundationsStyles.page}>
      <div style={column}>
        <Held key={state} preset={state} />
      </div>
    </div>
  ),
});

function HeldSlider({ start, readOnly }: { start: number; readOnly: boolean }): ReactElement {
  const [value, setValue] = useState(start);
  return (
    <VolumeSlider
      label={text.form.volume}
      value={value}
      onValueChange={setValue}
      {...volumeRange}
      ticks={volumeTicks}
      valueText={formatVolume}
      readOnly={readOnly}
    />
  );
}

/**
 * Figma's VolumeSlider at the width the form gives it. The scale is logarithmic and the thumb
 * rests on round values; an arrow key moves one of them.
 */
export const Slider = createPreview({
  controls: defineControls({
    value: {
      type: 'radio',
      options: ['1', '10', '25', '100', '1000', '5000'] as const,
      default: '10',
    },
    readOnly: { type: 'boolean', default: false },
  }),
  render: ({ value, readOnly }) => (
    <div className={foundationsStyles.page}>
      <div style={{ width: '35.25rem' }}>
        <HeldSlider key={value} start={Number(value)} readOnly={readOnly} />
      </div>
    </div>
  ),
});

const cardStates = ['empty', 'filled', 'not accepted'] as const;

function HeldCard({ state }: { state: (typeof cardStates)[number] }): ReactElement {
  const { value: _value, ...card } = useCardField(
    state === 'empty' ? '' : text.cardField[state === 'filled' ? 'good' : 'bad'],
    state === 'not accepted',
  );
  return <CardField {...card} />;
}

/** Figma's Card field: the frame around the payment provider's element, here around a stand-in. */
export const Card = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: cardStates, default: 'empty' },
  }),
  render: ({ state }) => (
    <div className={foundationsStyles.page}>
      <div style={column}>
        <HeldCard key={state} state={state} />
      </div>
    </div>
  ),
});

const paymentStates = ['default', 'not accepted', 'saving', 'couldn’t save'] as const;
const pay = text.payment.dialog;

function HeldPayment({ state }: { state: (typeof paymentStates)[number] }): ReactElement {
  const { value: _value, ...card } = useCardField(
    state === 'default' ? '' : text.cardField[state === 'not accepted' ? 'bad' : 'good'],
    state === 'not accepted',
  );
  return (
    <PaymentMethodForm
      card={card}
      error={state === 'couldn’t save' ? pay.failed : undefined}
      busy={state === 'saving'}
      labels={{ cancel: text.cancel, submit: pay.submit, saving: pay.saving }}
      onCancel={() => {}}
      onSubmit={() => {}}
    />
  );
}

/** Figma's Change payment method form, at the width its dialog gives it. */
export const PaymentMethod = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: paymentStates, default: 'default' },
  }),
  render: ({ state }) => (
    <div className={foundationsStyles.page}>
      <div style={{ width: '23.25rem' }}>
        <HeldPayment key={state} state={state} />
      </div>
    </div>
  ),
});
