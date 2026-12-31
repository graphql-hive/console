import { useRef, type ReactElement } from 'react';
import { Slider, Stack } from '@graphql-hive/honeycomb-primitives';
import { manageSubscriptionStyles as styles } from './manage-subscription-form.css';

export type VolumeSliderProps = {
  /** The reserved volume, in millions of operations a month. */
  value: number;
  onValueChange: (value: number) => void;
  /** The ends of the scale, in millions: 1 and 5000 for 1M to 5B. */
  min: number;
  max: number;
  /** The values named under the track: 1M, 10M, 100M, 1B, 5B. */
  ticks: readonly { value: number; label: string }[];
  /** Shows the value without letting it move. */
  readOnly?: boolean;
  /** Names the slider for assistive technology: "Reserved volume". */
  label: string;
  /** The volume as assistive technology reads it out: "100M". */
  valueText: (value: number) => string;
};

// How finely the track is cut. The thumb only rests on round values, so this is never seen.
const cuts = 1000;

/** Round values on a logarithmic scale: 1M steps to 10M, 5M to 100M, 50M to 1B, 500M beyond. */
function stops(min: number, max: number): number[] {
  const all: number[] = [];
  for (let value = min; value < max; ) {
    all.push(value);
    value += value < 10 ? 1 : 10 ** Math.floor(Math.log10(value)) / 2;
  }
  return [...all, max];
}

/**
 * Figma's VolumeSlider: one thumb on a logarithmic scale, so 1M and 5B fit on one track and the
 * low end stays easy to set. It rests on round values; the typed field beside it takes any.
 */
export function VolumeSlider({
  value,
  onValueChange,
  min,
  max,
  ticks,
  readOnly = false,
  label,
  valueText,
}: VolumeSliderProps): ReactElement {
  const span = Math.log10(max / min);
  const at = (volume: number) => Math.log10(Math.min(max, Math.max(min, volume)) / min) / span;
  const values = stops(min, max);
  const keyboard = useRef(false);
  const position = Math.round(at(value) * cuts);

  const move = (next: number) => {
    if (keyboard.current) {
      // A key moves one round value at a time, however far apart they are on the track.
      const index = values.findIndex(stop => stop >= value);
      const from = index === -1 ? values.length - 1 : index;
      const up = next > position;
      const to = up ? (values[from] === value ? from + 1 : from) : from - 1;
      onValueChange(values[Math.min(values.length - 1, Math.max(0, to))] ?? value);
      return;
    }
    const volume = min * 10 ** ((next / cuts) * span);
    onValueChange(
      values.reduce((nearest, stop) =>
        Math.abs(at(stop) - at(volume)) < Math.abs(at(nearest) - at(volume)) ? stop : nearest,
      ),
    );
  };

  return (
    <Stack
      gap={1.5}
      render={
        <div
          onKeyDownCapture={() => (keyboard.current = true)}
          onPointerDownCapture={() => (keyboard.current = false)}
        />
      }
    >
      <Slider
        label={label}
        min={0}
        max={cuts}
        step={1}
        value={position}
        disabled={readOnly}
        onValueChange={move}
        valueText={() => valueText(value)}
      />
      <div className={styles.scale} aria-hidden>
        {ticks.map(tick => (
          <span
            key={tick.value}
            className={styles.tick}
            // The thumb stays inside the track, so a label sits under where the thumb's middle is.
            style={{
              insetInlineStart: `calc(0.5rem + (100% - 1rem) * ${at(tick.value)})`,
              transform: `translateX(${at(tick.value) === 0 ? '-0.5rem' : at(tick.value) === 1 ? 'calc(-100% + 0.5rem)' : '-50%'})`,
            }}
          >
            {tick.label}
          </span>
        ))}
      </div>
    </Stack>
  );
}
