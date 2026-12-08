import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { BlockStage, BlockStates } from '../../../fixtures/block-states';
import { openTickets, openTicketsEdge } from '../../../fixtures/tokens';
import { TicketList } from './ticket-list';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/TicketList';

const label = 'Support tickets';
const footer = { href: '#/acme/support', children: 'All tickets' };

export const Playground = createPreview({
  controls: defineControls({
    variant: { type: 'radio', options: ['open', 'panel', 'tray'], default: 'panel' },
    wide: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <BlockStage
        label={label}
        size={values.wide ? 'm' : 's'}
        variant={values.variant}
        footer={footer}
      >
        <TicketList items={openTickets} />
      </BlockStage>
    </div>
  ),
});

export const States = createPreview(() => (
  <BlockStates
    label={label}
    layout="wrap"
    states={[
      { kind: 'empty', text: 'No open tickets.' },
      { kind: 'no-access', text: 'You don’t have permission to manage support tickets.' },
      'loading',
      'error',
    ]}
  />
));

export const EdgeContent = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.wrap}>
      <BlockStage label={label}>
        <TicketList items={openTicketsEdge} />
      </BlockStage>
      <BlockStage label={label} size="m">
        <TicketList items={openTicketsEdge} />
      </BlockStage>
    </div>
  </div>
));
