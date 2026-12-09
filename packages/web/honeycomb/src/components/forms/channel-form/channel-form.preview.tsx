import type { ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  channelFormPresets,
  useChannelForm,
  type ChannelFormPreset,
} from '../../../fixtures/use-channel-form';
import { ChannelForm } from './channel-form';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Forms/ChannelForm';

const sheet = {
  display: 'flex',
  flexDirection: 'column',
  width: '30.75rem',
  height: '36rem',
} as const;

function Held({ state }: { state: ChannelFormPreset }): ReactElement {
  const form = useChannelForm({ preset: state, onCancel: () => {}, onSaved: () => {} });
  return <ChannelForm {...form} />;
}

/**
 * Figma's ChannelForm at the size of the sheet. Picking a type brings in where it sends, the test
 * and the projects; `edit` is the same form for a channel that exists, with its type read only.
 */
export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: channelFormPresets, default: 'empty' },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <div style={sheet}>
        <Held key={values.state} state={values.state} />
      </div>
    </div>
  ),
});
