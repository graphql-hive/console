import { forwardRef, type ReactElement, type ReactNode, type Ref } from 'react';
import { Radio as BaseRadio } from '@base-ui/react/radio';
import { RadioGroup as BaseRadioGroup } from '@base-ui/react/radio-group';
import { Row } from '../../layouts/row/row';
import { Stack } from '../../layouts/stack/stack';
import { radioGroupStyles } from './radio-group.css';

export type RadioOption<Value extends string = string> = {
  value: Value;
  /** The option's name. In a card it is the title. */
  label: ReactNode;
  /** A line that says what the option is. Cards only. */
  description?: ReactNode;
  /** More under the description, such as a price or a list. Cards only. */
  content?: ReactNode;
  /** A Tag at the end of the title's line, such as "Current plan". Cards only. */
  tag?: ReactNode;
  disabled?: boolean;
};

export type RadioGroupProps<Value extends string = string> = {
  /** Figma's `kind`. `radio` is the bare control with its label; `card` is a whole card that selects. */
  kind?: 'radio' | 'card';
  options: readonly RadioOption<Value>[];
  value: Value | undefined;
  onValueChange: (value: Value) => void;
  /** Options run down the page by default. Cards in a `row` share its width equally. */
  direction?: 'column' | 'row';
  disabled?: boolean;
  /** The field's name in a form. */
  name?: string;
  /** Names the group for assistive technology. Or point at a visible label with `aria-labelledby`. */
  'aria-label'?: string;
  'aria-labelledby'?: string;
};

type RadioGroupItemProps = RadioOption & { kind: NonNullable<RadioGroupProps['kind']> };

const RadioGroupItem = forwardRef<HTMLElement, RadioGroupItemProps>(function RadioGroupItem(
  { kind, value, label, description, content, tag, disabled },
  ref,
) {
  const radio = (
    <BaseRadio.Root ref={ref} value={value} disabled={disabled} className={radioGroupStyles.radio}>
      <BaseRadio.Indicator keepMounted className={radioGroupStyles.dot} />
    </BaseRadio.Root>
  );
  if (kind === 'radio') {
    return (
      <label className={radioGroupStyles.option}>
        {radio}
        <span className={radioGroupStyles.label}>{label}</span>
      </label>
    );
  }
  return (
    <label className={radioGroupStyles.card}>
      <Row gap={2} render={<span />}>
        {radio}
        <span className={radioGroupStyles.title}>{label}</span>
        {tag ? <span className={radioGroupStyles.tag}>{tag}</span> : null}
      </Row>
      {description || content ? (
        <Stack gap={1.5} render={<span />}>
          {description ? <span className={radioGroupStyles.description}>{description}</span> : null}
          {content}
        </Stack>
      ) : null}
    </label>
  );
});

/**
 * One choice out of several. Arrow keys move the choice; Tab enters and leaves the group. Its ref
 * is the radio Tab lands on: the picked one, or the first that can be picked.
 */
export const RadioGroup = forwardRef(function RadioGroup<Value extends string>(
  {
    kind = 'radio',
    options,
    value,
    onValueChange,
    direction = 'column',
    disabled,
    name,
    ...aria
  }: RadioGroupProps<Value>,
  ref: Ref<HTMLElement>,
) {
  const enabled = options.filter(option => !option.disabled);
  const stop = (enabled.find(option => option.value === value) ?? enabled[0])?.value;
  return (
    <BaseRadioGroup
      {...aria}
      className={radioGroupStyles.group({ kind, direction })}
      // Base UI reads no value as null.
      value={value ?? null}
      onValueChange={next => onValueChange(next as Value)}
      disabled={disabled}
      name={name}
    >
      {options.map(option => (
        <RadioGroupItem
          key={option.value}
          ref={option.value === stop ? ref : undefined}
          kind={kind}
          {...option}
        />
      ))}
    </BaseRadioGroup>
  );
  // forwardRef drops the type parameter, so the cast gives it back.
}) as <Value extends string = string>(
  props: RadioGroupProps<Value> & { ref?: Ref<HTMLElement> },
) => ReactElement;
