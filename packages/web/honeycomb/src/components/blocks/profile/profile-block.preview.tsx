import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { profileSettings } from '../../../fixtures/profile-settings';
import { ProfileBlock, type ProfileBlockProps } from './profile-block';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/ProfileBlock';

const text = profileSettings.profile;

type HeldProps = Pick<ProfileBlockProps, 'state'> & { saving: boolean; rejected: boolean };

// Holds the names being typed, as the app would.
function Held({ state, saving, rejected }: HeldProps): ReactElement {
  const [fullName, setFullName] = useState('User');
  const [displayName, setDisplayName] = useState(rejected ? '' : 'User');
  return (
    <ProfileBlock
      state={state}
      fullName={{ label: text.fullName, value: fullName, onValueChange: setFullName }}
      displayName={{
        label: text.displayName,
        value: displayName,
        onValueChange: setDisplayName,
        error: rejected ? text.displayNameMissing : undefined,
      }}
      onSave={() => {}}
      saveDisabled={saving}
      labels={text}
    />
  );
}

export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: ['default', 'loading'], default: 'default' },
    /** Not drawn in Figma. */
    saving: { type: 'boolean', default: false },
    /** Not drawn in Figma. */
    rejected: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.width.full}>
        <Held key={String(values.rejected)} {...values} />
      </div>
    </div>
  ),
});
