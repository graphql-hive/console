import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { AlertStateBar, type AlertStateSegment } from './alert-state-bar';

export const nav: NavPath = 'Data/AlertStateBar';

const weeks: Record<string, AlertStateSegment[]> = {
  'fired twice': [
    { state: 'normal', share: 60 },
    { state: 'pending', share: 4 },
    { state: 'firing', share: 18 },
    { state: 'recovering', share: 6 },
    { state: 'normal', share: 80 },
  ],
  'firing now': [
    { state: 'normal', share: 69 },
    { state: 'firing', share: 3 },
    { state: 'normal', share: 68 },
    { state: 'firing', share: 4 },
  ],
  'never fired': [{ state: 'normal', share: 1 }],
  paused: [{ state: 'paused', share: 1 }],
};

/** A week of one alert's states, oldest first. A short stretch keeps a sliver so it can be seen. */
export const Playground = createPreview({
  controls: defineControls({
    week: { type: 'radio', options: Object.keys(weeks), default: 'fired twice' },
    width: { type: 'radio', options: ['150', '176', '320'], default: '176' },
  }),
  render: values => (
    <div style={{ width: Number(values.width) }}>
      <AlertStateBar segments={weeks[values.week]!} label={`This week: ${values.week}`} />
    </div>
  ),
});
