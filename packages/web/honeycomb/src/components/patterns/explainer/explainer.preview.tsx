import { useState } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Button } from '@graphql-hive/honeycomb-primitives';
import { dismissLabel, newLabel } from '../../../fixtures/labels';
import { Stack } from '../../layouts/stack/stack';
import { Explainer } from './explainer';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Patterns/Explainer';

const operations = 'Each unique combination of query text and operation name counts once.';
const graphs =
  'A target can now hold more than one graph, for example a public API and an internal one built from the same subgraphs. Each graph has its own schema, checks and usage.';
const docs = {
  href: 'https://the-guild.dev/graphql/hive/docs',
  target: '_blank',
  rel: 'noreferrer',
};
const dismiss = { label: dismissLabel, onClick: () => undefined };

export const Playground = createPreview({
  controls: defineControls({
    tone: { type: 'radio', options: ['neutral', 'new'], default: 'neutral' },
    title: { type: 'text', default: 'What counts as an operation?' },
    children: { type: 'text', default: operations },
    tag: { type: 'boolean', default: false },
    link: { type: 'boolean', default: true },
    dismissible: { type: 'boolean', default: true },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <div className={foundationsStyles.wide}>
        <Explainer
          tone={values.tone}
          title={values.title}
          tag={values.tag ? newLabel : undefined}
          link={values.link ? { ...docs, label: 'Operations in the docs' } : undefined}
          dismiss={values.dismissible ? dismiss : undefined}
        >
          {values.children}
        </Explainer>
      </div>
    </div>
  ),
});

export const Tones = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.wide}>
      <Stack gap={4}>
        <Explainer
          title="What counts as an operation?"
          link={{ ...docs, label: 'Operations in the docs' }}
          dismiss={dismiss}
        >
          {operations}
        </Explainer>
        <Explainer
          tone="new"
          icon="graph"
          title="Graphs are new"
          tag={newLabel}
          link={{ ...docs, label: 'Learn about graphs' }}
          dismiss={dismiss}
        >
          {graphs}
        </Explainer>
      </Stack>
    </div>
  </div>
));

export const Dismissing = createPreview(() => {
  const [shown, setShown] = useState(true);
  return (
    <div className={foundationsStyles.page}>
      <div className={foundationsStyles.wide}>
        {shown ? (
          <Explainer
            title="What counts as an operation?"
            link={{ ...docs, label: 'Operations in the docs' }}
            dismiss={{ label: dismissLabel, onClick: () => setShown(false) }}
          >
            {operations}
          </Explainer>
        ) : (
          <Button size="sm" onClick={() => setShown(true)}>
            Show it again
          </Button>
        )}
      </div>
    </div>
  );
});

export const EdgeContent = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.wide}>
      <Stack gap={4}>
        <Explainer title="What counts as an operation?">{operations}</Explainer>
        <Explainer
          tone="new"
          icon="graph"
          title="Graphs are new, and every target you already have keeps the one graph it had before"
          tag={newLabel}
          link={{ ...docs, label: 'Learn about graphs, how they compose and how usage is counted' }}
          dismiss={dismiss}
        >
          {graphs} {graphs}
        </Explainer>
        <Explainer title="No link" dismiss={dismiss}>
          {operations}
        </Explainer>
      </Stack>
    </div>
  </div>
));
