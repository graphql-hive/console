import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  openTicket,
  solvedTicket,
  support,
  supportTickets,
  ticketRow,
  ticketsBlockLabels,
  ticketThreadLabels,
} from '../../../fixtures/support';
import { AboutTicket } from './about-ticket';
import { SupportMessage } from './support-message';
import { TicketThread } from './ticket-thread';
import { TicketsBlock } from './tickets-block';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/Support';

const ticketStates = ['list', 'empty', 'loading', 'error', 'no-access', 'unavailable'] as const;

/** Figma's Tickets block. Its Status and Priority selects are the screen's to pass, so it is left out here. */
export const Tickets = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: ticketStates, default: 'list' },
  }),
  render: ({ state }) => (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.width.full}>
        <TicketsBlock
          state={state}
          tickets={supportTickets.map(ticketRow)}
          count={supportTickets.length}
          onCreate={() => {}}
          onRetry={() => {}}
          labels={ticketsBlockLabels}
        />
      </div>
    </div>
  ),
});

const threadStates = ['open', 'replying', 'sending', 'error', 'solved', 'loading'] as const;
const column = { width: '52.9375rem' } as const;

function HeldThread({ state }: { state: (typeof threadStates)[number] }): ReactElement {
  const [reply, setReply] = useState<string>(
    state === 'open' || state === 'solved' || state === 'loading' ? '' : support.ticket.reply,
  );
  return (
    <TicketThread
      state={state === 'replying' || state === 'solved' ? 'open' : state}
      messages={state === 'solved' ? solvedTicket.messages : openTicket.messages}
      reply={reply}
      onReplyChange={setReply}
      onSend={() => {}}
      labels={ticketThreadLabels}
    />
  );
}

/** Figma's Ticket thread, at the width it has beside About ticket. A solved ticket keeps its reply box. */
export const Thread = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: threadStates, default: 'open' },
  }),
  render: ({ state }) => (
    <div className={blockPreviewStyles.page}>
      <div style={column}>
        <HeldThread key={state} state={state} />
      </div>
    </div>
  ),
});

const messageWidth = { width: '47.5rem' } as const;

/** Figma's SupportMessage: the Hive team's side sits on a tray. */
export const Message = createPreview({
  controls: defineControls({
    from: { type: 'radio', options: ['organization', 'hive'] as const, default: 'organization' },
  }),
  render: ({ from }) => (
    <div className={blockPreviewStyles.page}>
      <div style={messageWidth}>
        {from === 'hive' ? (
          <SupportMessage from="hive" author="Hive support" initials="H" time="Today, 09:15">
            Message from the Hive team.
          </SupportMessage>
        ) : (
          <SupportMessage from="organization" author="User" time="Today, 09:02">
            Message from someone in your organization.
          </SupportMessage>
        )}
      </div>
    </div>
  ),
});

const aboutStates = ['open', 'solved', 'loading'] as const;
const aside = { width: '18.8125rem' } as const;

/** Figma's About ticket, at the width of the Wide page's aside. */
export const About = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: aboutStates, default: 'open' },
  }),
  render: ({ state }) => {
    const ticket = state === 'solved' ? solvedTicket : openTicket;
    return (
      <div className={blockPreviewStyles.page}>
        <div style={aside}>
          <AboutTicket
            state={state === 'loading' ? 'loading' : 'default'}
            facts={ticket.facts}
            note={ticket.note}
            labels={{ title: support.ticket.about }}
          />
        </div>
      </div>
    );
  },
});
