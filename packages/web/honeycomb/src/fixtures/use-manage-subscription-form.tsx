import { useEffect, useRef, useState } from 'react';
import { Input } from '@graphql-hive/honeycomb-primitives';
import type { CardFieldProps } from '../components/forms/manage-subscription-form/card-field';
import type { ManageSubscriptionFormProps } from '../components/forms/manage-subscription-form/manage-subscription-form';
import {
  formatVolume,
  parseVolume,
  planOptions,
  priceRows,
  priceTableLabels,
  priceTotals,
  reservedVolume,
  subscription,
  usedVolume,
  volumeRange,
  volumeTicks,
  type Plan,
} from './subscription';

const text = subscription.form;
const cardText = subscription.cardField;

/** Figma's states of ManageSubscriptionForm. Each one only places the form it opens with. */
export const manageSubscriptionPresets = [
  'on hobby',
  'upgrade to pro',
  'card details not accepted',
  'discount code not valid',
  'upgrade failed',
  'upgrading',
  'on pro',
  'change volume',
  'volume not valid',
  'volume below usage',
  'downgrade to hobby',
  'enterprise selected',
  'on enterprise',
  'loading',
] as const;

export type ManageSubscriptionPreset = (typeof manageSubscriptionPresets)[number];

const starts: Record<
  ManageSubscriptionPreset,
  { current: Plan; plan: Plan; typed?: string; card?: string; discount?: string }
> = {
  'on hobby': { current: 'hobby', plan: 'hobby' },
  'upgrade to pro': { current: 'hobby', plan: 'pro' },
  'card details not accepted': { current: 'hobby', plan: 'pro', card: cardText.bad },
  'discount code not valid': {
    current: 'hobby',
    plan: 'pro',
    card: cardText.good,
    discount: text.discountBad,
  },
  'upgrade failed': { current: 'hobby', plan: 'pro', card: cardText.good },
  upgrading: { current: 'hobby', plan: 'pro', card: cardText.good },
  'on pro': { current: 'pro', plan: 'pro' },
  'change volume': { current: 'pro', plan: 'pro', typed: '25M' },
  'volume not valid': { current: 'pro', plan: 'pro', typed: '25 million' },
  'volume below usage': { current: 'pro', plan: 'pro', typed: '4M' },
  'downgrade to hobby': { current: 'pro', plan: 'hobby' },
  'enterprise selected': { current: 'hobby', plan: 'enterprise' },
  'on enterprise': { current: 'enterprise', plan: 'enterprise' },
  loading: { current: 'hobby', plan: 'hobby' },
};

type Options = {
  preset: ManageSubscriptionPreset;
  onCancel: () => void;
  /** Given the volume reserved, in millions. */
  onUpgraded: (millions: number) => void;
  onUpgradeFailed: () => void;
  onVolumeUpdated: (millions: number) => void;
  onDowngraded: () => void;
  onContact: () => void;
};

/** A stand-in for the payment provider's element: one plain field, labeled as theirs would be. */
export function useCardField(start = '', turnedDown = false): CardFieldProps & { value: string } {
  const [value, setValue] = useState(start);
  const [error, setError] = useState(turnedDown);
  return {
    value,
    label: cardText.label,
    secured: cardText.secured,
    help: cardText.help,
    error: error ? cardText.error : undefined,
    children: ({ labelId, helpId }) => (
      <Input
        aria-labelledby={labelId}
        aria-describedby={helpId}
        inputMode="numeric"
        autoComplete="off"
        invalid={error || undefined}
        value={value}
        placeholder={cardText.placeholder}
        onChange={event => {
          setValue(event.currentTarget.value);
          setError(false);
        }}
      />
    ),
  };
}

/**
 * Holds a plan change being made and answers it as the app would. `confirm` is the question asked
 * before a downgrade.
 */
export function useManageSubscriptionForm(options: Options): {
  form: ManageSubscriptionFormProps;
  confirm: { open: boolean; busy: boolean; onClose: () => void; onConfirm: () => void };
} {
  const start = starts[options.preset];
  const typedStart = start.typed ?? formatVolume(reservedVolume);
  const [plan, setPlan] = useState<Plan>(start.plan);
  const [volume, setVolume] = useState(parseVolume(typedStart) ?? reservedVolume);
  const [typed, setTyped] = useState(typedStart);
  const [discount, setDiscount] = useState(start.discount ?? '');
  const [discountChecked, setDiscountChecked] = useState(start.discount !== undefined);
  const [fails, setFails] = useState(options.preset === 'upgrade failed');
  const [confirming, setConfirming] = useState(false);
  // The `upgrading` state stays on its way, so the sending look can be studied.
  const [busy, setBusy] = useState(options.preset === 'upgrading');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const send = (answer: () => void) => {
    setBusy(true);
    timer.current = setTimeout(() => {
      setBusy(false);
      answer();
    }, 900);
  };
  const card = useCardField(start.card, options.preset === 'card details not accepted');

  const { current } = start;
  const typedWrong = parseVolume(typed) === undefined;
  const changed = volume !== reservedVolume;
  const discountWrong = discountChecked && discount.trim() === text.discountBad;
  const cancel = {
    label: subscription.cancel,
    variant: 'secondary',
    disabled: busy,
    onClick: options.onCancel,
  } as const;
  const contact = { label: text.submit.contact, onClick: options.onContact } as const;

  const upgrading = current === 'hobby' && plan === 'pro';
  const onPro = current === 'pro' && plan === 'pro';
  const downgrading = current === 'pro' && plan === 'hobby';
  const contract = current === 'enterprise';

  const form: ManageSubscriptionFormProps = {
    state: options.preset === 'loading' ? 'loading' : 'ready',
    notice: contract ? text.onEnterprise : undefined,
    plan: {
      label: text.plan,
      value: plan,
      onValueChange: value => (busy ? undefined : setPlan(value as Plan)),
      options: planOptions.map(option => ({ ...option, disabled: contract })),
      current,
      help: current === 'hobby' && plan === 'hobby' ? text.onHobby : undefined,
      warning: downgrading ? text.downgrade : undefined,
    },
    volume:
      upgrading || onPro
        ? {
            ...volumeRange,
            ticks: volumeTicks,
            valueText: formatVolume,
            label: text.volume,
            value: volume,
            onValueChange: next => {
              if (busy) {
                return;
              }
              setVolume(next);
              setTyped(formatVolume(next));
            },
            help: onPro && changed ? text.volumeChanged(reservedVolume) : text.volumeHelp,
            field: {
              label: text.volumeField,
              value: typed,
              onValueChange: next => {
                if (busy) {
                  return;
                }
                setTyped(next);
                const read = parseVolume(next);
                if (read !== undefined) {
                  setVolume(read);
                }
              },
              error: typedWrong ? text.volumeError : undefined,
            },
            warning:
              onPro && !typedWrong && volume < usedVolume
                ? text.volumeBelowUsage(volume)
                : undefined,
          }
        : undefined,
    summary: contract
      ? undefined
      : plan === 'enterprise'
        ? { label: text.summary, text: text.enterprise }
        : plan === 'hobby'
          ? {
              label: text.summary,
              table: { rows: priceRows.hobby(), total: priceTotals.hobby() },
              help: downgrading ? text.downgradeHelp : undefined,
            }
          : upgrading
            ? {
                label: text.summary,
                table: { rows: priceRows.trial(volume), total: priceTotals.trial(volume) },
                help: text.trialHelp,
              }
            : {
                label: text.summary,
                // A volume below this month's usage isn't priced until it is confirmed.
                table: {
                  rows: priceRows.pro(volume < usedVolume ? reservedVolume : volume),
                  total: priceTotals.pro(volume < usedVolume ? reservedVolume : volume),
                },
              },
    payment: upgrading
      ? {
          discount: {
            label: text.discount,
            value: discount,
            placeholder: text.discountPlaceholder,
            onValueChange: next => {
              setDiscount(next);
              setDiscountChecked(false);
            },
            error: discountWrong ? text.discountError : undefined,
          },
          card,
        }
      : undefined,
    actions: contract
      ? [contact]
      : plan === 'enterprise'
        ? [cancel, contact]
        : upgrading
          ? [
              cancel,
              {
                label: busy ? text.sending.upgrade : text.submit.upgrade,
                submit: true,
                disabled: busy,
              },
            ]
          : onPro
            ? [
                cancel,
                {
                  label: busy ? text.sending.volume : text.submit.volume,
                  submit: true,
                  disabled: busy || !changed || typedWrong,
                },
              ]
            : downgrading
              ? [cancel, { label: text.submit.downgrade, submit: true, variant: 'danger' }]
              : undefined,
    labels: { ...priceTableLabels, current: text.current },
    onSubmit: () => {
      if (busy) {
        return;
      }
      if (upgrading) {
        setDiscountChecked(true);
        if (discount.trim() === text.discountBad) {
          return;
        }
        if (fails) {
          setFails(false);
          send(options.onUpgradeFailed);
          return;
        }
        send(() => options.onUpgraded(volume));
      } else if (onPro && changed && !typedWrong) {
        send(() => options.onVolumeUpdated(volume));
      } else if (downgrading) {
        setConfirming(true);
      }
    },
  };

  return {
    form,
    confirm: {
      open: confirming,
      busy,
      onClose: () => setConfirming(false),
      onConfirm: () =>
        send(() => {
          setConfirming(false);
          options.onDowngraded();
        }),
    },
  };
}
