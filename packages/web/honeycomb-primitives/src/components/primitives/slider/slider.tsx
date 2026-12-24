import { forwardRef } from 'react';
import { Slider as BaseSlider } from '@base-ui/react/slider';
import { sliderStyles } from './slider.css';

type Range = readonly [number, number];

type Shared = {
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  /** The field's name when the slider is in a form. */
  name?: string;
  /** How a value is read out by assistive technology, such as a percentage or a unit. */
  format?: Intl.NumberFormatOptions;
  /** The value in words, for a track whose numbers are not what the person is choosing: "100M". */
  valueText?: (value: number) => string;
};

type One = Shared & {
  value: number;
  /** Called while dragging and on each key press. */
  onValueChange: (value: number) => void;
  /** Called when the person lets go, for work that shouldn't run on every step. */
  onValueCommitted?: (value: number) => void;
  /** Names the slider for assistive technology, such as "Sample rate". */
  label: string;
};

type Two = Shared & {
  value: Range;
  onValueChange: (value: Range) => void;
  onValueCommitted?: (value: Range) => void;
  /** Names each thumb for assistive technology, such as "Shortest duration" and "Longest duration". */
  label: readonly [string, string];
};

export type SliderProps = One | Two;

const isRange = (props: SliderProps): props is Two => typeof props.value !== 'number';

/**
 * A track with a filled range. A number picks one value, filled from the start of the track; a
 * pair picks a range between two values. It shows no number: put the value beside it. Its ref is
 * the first thumb's input, which is what takes focus.
 */
export const Slider = forwardRef<HTMLInputElement, SliderProps>(function Slider(props, ref) {
  const { min, max, step, disabled, name, format, valueText } = props;
  const shared = { min, max, step, disabled, name, format, thumbAlignment: 'edge' as const };
  const track = (labels: readonly string[]) => (
    <BaseSlider.Control className={sliderStyles.control}>
      <BaseSlider.Track className={sliderStyles.track}>
        <BaseSlider.Indicator className={sliderStyles.range} />
        {labels.map((label, index) => (
          <BaseSlider.Thumb
            key={index}
            index={index}
            inputRef={index === 0 ? ref : undefined}
            getAriaLabel={() => label}
            getAriaValueText={valueText ? (_formatted, value) => valueText(value) : undefined}
            className={sliderStyles.thumb}
          />
        ))}
      </BaseSlider.Track>
    </BaseSlider.Control>
  );

  if (isRange(props)) {
    const { onValueChange, onValueCommitted } = props;
    return (
      <BaseSlider.Root<Range>
        {...shared}
        className={sliderStyles.root}
        value={props.value}
        onValueChange={next => onValueChange(next)}
        onValueCommitted={onValueCommitted ? next => onValueCommitted(next) : undefined}
      >
        {track(props.label)}
      </BaseSlider.Root>
    );
  }

  const { onValueChange, onValueCommitted } = props;
  return (
    <BaseSlider.Root<number>
      {...shared}
      className={sliderStyles.root}
      value={props.value}
      onValueChange={next => onValueChange(next)}
      onValueCommitted={onValueCommitted ? next => onValueCommitted(next) : undefined}
    >
      {track([props.label])}
    </BaseSlider.Root>
  );
});
