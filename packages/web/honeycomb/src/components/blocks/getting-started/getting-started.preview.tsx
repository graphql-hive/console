import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Text } from '@graphql-hive/honeycomb-primitives';
import {
  gettingStartedEdge,
  newMemberNotes,
  newOrganizationSteps,
} from '../../../fixtures/getting-started';
import { GettingStarted } from './getting-started';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/GettingStarted';

type RowProps = { kind: 'new-org' | 'new-member'; done?: number };

function Row({ kind, done = 0 }: RowProps): ReactElement {
  const [hidden, setHidden] = useState(false);
  if (hidden) {
    return (
      <Text variant="body-dense" tone="secondary">
        Hidden for this person. Reload to bring it back.
      </Text>
    );
  }
  const hide = { label: 'Hide', onClick: () => setHidden(true) };
  return kind === 'new-org' ? (
    <GettingStarted
      label="Getting started"
      meta={`${done} of 4 done`}
      hide={hide}
      steps={newOrganizationSteps(done)}
    />
  ) : (
    <GettingStarted label="Getting started" hide={hide} steps={newMemberNotes} />
  );
}

export const Playground = createPreview({
  controls: defineControls({
    kind: { type: 'radio', options: ['new-org', 'new-member'], default: 'new-org' },
    done: { type: 'radio', options: ['0', '1', '2', '3'], default: '0' },
    narrow: { type: 'boolean', default: false },
  }),
  render: values => {
    const width = values.narrow ? 'm' : 'full';
    return (
      <div className={blockPreviewStyles.page}>
        <div className={blockPreviewStyles.width[width]}>
          <Row kind={values.kind} done={Number(values.done)} />
        </div>
      </div>
    );
  },
});

export const Kinds = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <Row kind="new-org" />
    <Row kind="new-org" done={2} />
    <Row kind="new-member" />
  </div>
));

export const EdgeContent = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <GettingStarted
      label="Getting started"
      meta="1 of 3 done"
      hide={{ label: 'Hide', onClick: () => undefined }}
      steps={gettingStartedEdge}
    />
    <div className={blockPreviewStyles.width.m}>
      <Row kind="new-org" done={1} />
    </div>
    <div className={blockPreviewStyles.width.s}>
      <Row kind="new-member" />
    </div>
  </div>
));
