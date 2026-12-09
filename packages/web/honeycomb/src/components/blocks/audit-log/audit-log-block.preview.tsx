import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { auditLogBlockLabels, auditLogEvents, auditLogPage } from '../../../fixtures/audit-log';
import { AuditLogBlock, type AuditLogBlockProps } from './audit-log-block';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/AuditLogBlock';

type HeldProps = Pick<AuditLogBlockProps, 'state' | 'events'> & { open: boolean };

function Held({ state, events, open }: HeldProps): ReactElement {
  const [openId, setOpenId] = useState(open ? events[0]?.id : undefined);
  return (
    <AuditLogBlock
      state={state}
      events={events}
      openId={openId}
      onOpenChange={setOpenId}
      count={events.length > 0 ? auditLogPage.count(events.length) : undefined}
      onLoadMore={events.length > 0 ? () => undefined : undefined}
      onRetry={() => undefined}
      labels={auditLogBlockLabels}
    />
  );
}

/** Figma's Audit log block. Choose a row to open its event's details under it. */
export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: ['populated', 'loading', 'error'], default: 'populated' },
    eventOpen: { type: 'boolean', default: false },
    nothingMatches: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <Held
        key={`${values.eventOpen} ${values.nothingMatches}`}
        state={values.state}
        events={values.nothingMatches ? [] : auditLogEvents}
        open={values.eventOpen}
      />
    </div>
  ),
});

export const EdgeContent = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.width.l}>
      <Held
        state="populated"
        open
        events={[
          {
            ...auditLogEvents[0]!,
            event: 'Composition version changed on a target with a very long name',
            details:
              'acme-storefront-platform-engineering / staging-long-lived, Composition 1 to 2, native federation turned on',
            who: 'sam.rivera.platform-engineering@acme-storefront.example',
          },
          ...auditLogEvents.slice(1, 3),
        ]}
      />
    </div>
  </div>
));
