import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  activityPreferences,
  bellPreferences,
  profileSettings,
} from '../../../fixtures/profile-settings';
import { PreferencesBlock, type PreferencesBlockProps } from './preferences-block';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/PreferencesBlock';

const blocks = {
  bell: { labels: profileSettings.bell, preferences: bellPreferences },
  activity: { labels: profileSettings.activity, preferences: activityPreferences },
};

type HeldProps = Pick<PreferencesBlockProps, 'state'> & { block: keyof typeof blocks };

// Holds the switches, as the app would.
function Held({ block, state }: HeldProps): ReactElement {
  const [preferences, setPreferences] = useState(blocks[block].preferences);
  return (
    <PreferencesBlock
      state={state}
      preferences={preferences}
      onPreferenceChange={(id, on) =>
        setPreferences(now => now.map(entry => (entry.id === id ? { ...entry, on } : entry)))
      }
      labels={blocks[block].labels}
    />
  );
}

export const Playground = createPreview({
  controls: defineControls({
    block: { type: 'radio', options: ['bell', 'activity'], default: 'activity' },
    /** `loading` is not drawn in Figma. */
    state: { type: 'radio', options: ['default', 'loading'], default: 'default' },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.width.full}>
        <Held key={values.block} {...values} />
      </div>
    </div>
  ),
});
