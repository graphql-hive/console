import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Button } from '@graphql-hive/honeycomb-primitives';
import { alertPageText } from '../../../fixtures/metric-alert-pages';
import { ManageBlock } from './manage-block';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/ManageBlock';

const text = alertPageText.manage;

function Held({ actions }: { actions: boolean }): ReactElement {
  const [checking, setChecking] = useState(true);
  return (
    <ManageBlock
      label={text.title}
      toggle={{
        label: text.checking,
        description: checking ? text.on : text.off,
        checked: checking,
        onCheckedChange: setChecking,
      }}
    >
      {actions ? (
        <Button size="sm" variant="danger" onClick={() => {}}>
          Delete
        </Button>
      ) : null}
    </ManageBlock>
  );
}

/** The Manage tray: a switch that pauses an alert or a channel, and buttons under it for a channel. */
export const Playground = createPreview({
  controls: defineControls({
    actions: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.width.s}>
        <Held {...values} />
      </div>
    </div>
  ),
});
