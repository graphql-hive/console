import { useState } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Stack } from '@graphql-hive/honeycomb-primitives';
import { ContextButton } from './context-button';
import { foundationsStyles } from '../../../foundations/foundations.css';
import { contextButtonPreviewStyles } from './context-button.preview.css';

export const nav: NavPath = 'Navigation/ContextButton';

function Toggling(props: { project: string; target?: string; graph?: string }) {
  const [open, setOpen] = useState(false);
  return <ContextButton {...props} aria-expanded={open} onClick={() => setOpen(!open)} />;
}

export const Playground = createPreview({
  controls: defineControls({
    project: { type: 'text', default: 'storefront-api' },
    target: { type: 'text', default: 'production' },
    graph: { type: 'text', default: 'default' },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <div>
        <Toggling
          project={values.project}
          target={values.target || undefined}
          graph={values.graph || undefined}
        />
      </div>
    </div>
  ),
});

export const Places = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Stack gap={3}>
      <div>
        <ContextButton project="storefront-api" />
      </div>
      <div>
        <ContextButton project="storefront-api" target="production" />
      </div>
      <div>
        <ContextButton project="storefront-api" target="production" graph="default" />
      </div>
      <div>
        <ContextButton project="storefront-api" target="production" graph="default" aria-expanded />
      </div>
      <div className={contextButtonPreviewStyles.narrow}>
        <ContextButton
          project="storefront-federation-gateway"
          target="staging-eu-west-preview"
          graph="public"
        />
      </div>
    </Stack>
  </div>
));
