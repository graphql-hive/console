import { useState } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Stack } from '../stack/stack';
import { ContextButton } from './context-button';
import * as foundations from '../foundations/foundations.css';
import * as preview from './context-button.preview.css';

export const nav: NavPath = 'Navigation/ContextButton';

function Toggling(props: { project: string; target?: string; graph?: string }) {
  const [open, setOpen] = useState(false);
  return <ContextButton {...props} aria-expanded={open} onClick={() => setOpen(!open)} />;
}

export const Playground = createPreview({
  controls: defineControls({
    project: { type: 'text', default: 'graphql-hive' },
    target: { type: 'text', default: 'production' },
    graph: { type: 'text', default: 'default' },
  }),
  render: values => (
    <div className={foundations.page}>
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
  <div className={foundations.page}>
    <Stack gap={3}>
      <div>
        <ContextButton project="graphql-hive" />
      </div>
      <div>
        <ContextButton project="graphql-hive" target="production" />
      </div>
      <div>
        <ContextButton project="graphql-hive" target="production" graph="default" />
      </div>
      <div>
        <ContextButton project="graphql-hive" target="production" graph="default" aria-expanded />
      </div>
      <div className={preview.narrow}>
        <ContextButton
          project="storefront-federation-gateway"
          target="staging-eu-west-preview"
          graph="public"
        />
      </div>
    </Stack>
  </div>
));
