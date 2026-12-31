import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { slugBlockLabels, slugBlockValues } from '../../../fixtures/labels';
import { SlugBlock, type SlugBlockProps } from './slug-block';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/SlugBlock';

type HeldProps = Pick<SlugBlockProps, 'state' | 'saving'> & {
  scope: keyof typeof slugBlockLabels;
  rejected: boolean;
};

// Holds the slug being typed, as the app would.
function Held({ scope, rejected, ...block }: HeldProps): ReactElement {
  const [value, setValue] = useState(slugBlockValues[scope]);
  return (
    <SlugBlock
      {...block}
      value={value}
      onValueChange={setValue}
      onSave={() => {}}
      error={rejected ? 'This slug is taken. Try another.' : undefined}
      labels={slugBlockLabels[scope]}
    />
  );
}

export const Playground = createPreview({
  controls: defineControls({
    scope: {
      type: 'radio',
      options: ['organization', 'project', 'target'],
      default: 'organization',
    },
    state: { type: 'radio', options: ['default', 'view-only', 'loading'], default: 'default' },
    /** Not drawn in Figma. */
    saving: { type: 'boolean', default: false },
    /** Not drawn in Figma. */
    rejected: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.width.full}>
        <Held key={values.scope} {...values} />
      </div>
    </div>
  ),
});
