import { useId, type ReactElement, type ReactNode } from 'react';
import { Link, RadioGroup } from '@graphql-hive/honeycomb-primitives';
import { fieldStyles } from '@graphql-hive/honeycomb-primitives/components/primitives/field/field.css';

export type TokenKindOption<Kind extends string = string> = {
  value: Kind;
  /** The kind's name: "Organization", "CDN". */
  label: string;
  /** What it is for: "CI for one project". */
  description: ReactNode;
  /** A kind that can't be made from this page. */
  disabled?: boolean;
};

export type TokenKindFieldProps<Kind extends string = string> = {
  label: string;
  /** `preset` shows the kind the page started with and Change kind; `choose` offers every kind. */
  mode: 'choose' | 'preset';
  value: Kind;
  onValueChange: (value: Kind) => void;
  options: readonly TokenKindOption<Kind>[];
  /** The preset card's title, with where the token is made: "Project · storefront-api". */
  presetLabel?: string;
  /** Under the cards while choosing. */
  help?: ReactNode;
  /** Change kind was chosen: the app switches to `choose`. */
  onChange: () => void;
  labels: { change: string };
};

/**
 * Figma's Token kind, the first field of New token. A page starts it on its own kind, so most
 * people never see the choice; Change kind lays out every kind as cards.
 */
export function TokenKindField<Kind extends string = string>({
  label,
  mode,
  value,
  onValueChange,
  options,
  presetLabel,
  help,
  onChange,
  labels,
}: TokenKindFieldProps<Kind>): ReactElement {
  const id = useId();
  const current = options.find(option => option.value === value);
  const shown =
    mode === 'preset'
      ? current
        ? [{ ...current, label: presetLabel ?? current.label, disabled: false }]
        : []
      : options;
  return (
    <div className={fieldStyles.field}>
      <span id={id} className={fieldStyles.label}>
        {label}
      </span>
      <RadioGroup
        kind="card"
        aria-labelledby={id}
        value={value}
        onValueChange={onValueChange}
        options={shown}
      />
      {mode === 'preset' ? (
        <span className={fieldStyles.choice}>
          <Link kind="inline" render={<button type="button" />} onClick={onChange}>
            {labels.change}
          </Link>
        </span>
      ) : help ? (
        <span className={fieldStyles.help}>{help}</span>
      ) : null}
    </div>
  );
}
