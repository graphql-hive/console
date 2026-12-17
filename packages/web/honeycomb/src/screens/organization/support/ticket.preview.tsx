import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { AboutTicket } from '../../../components/blocks/support/about-ticket';
import { TicketThread } from '../../../components/blocks/support/ticket-thread';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { nectar, send, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import {
  ReplyToSupportTicketDocument,
  SupportTicketDocument,
  SupportTicketsDocument,
  toTicketPage,
  toTickets,
} from '../../../fixtures/queries/support';
import { support, ticketThreadLabels } from '../../../fixtures/support';
import { FixtureShell, useScreenOrganization, type FixtureLink } from '../../fixture-shell';

export const nav: NavPath = 'Screens/Organization/Support/Ticket';

const states = [
  'open',
  'replying',
  'sending',
  'couldn’t send',
  'solved',
  'loading',
  'not found',
] as const;

type Values = { state: (typeof states)[number] };

const text = support.ticket;
const backHere = { children: text.back, href: '#' };

export function Ticket({
  state,
  ticketId,
  backLink,
}: Values & {
  /** The ticket to open. Without it, the newest one that is open, or solved for that state. */
  ticketId?: string;
  backLink?: FixtureLink;
}): ReactElement {
  const back = { ...backHere, ...backLink };
  const { organization, shell } = useScreenOrganization();
  const listed = toTickets(
    useAnswer(SupportTicketsDocument, { organizationSlug: organization }),
    nectar.now,
  );
  const wanted = state === 'solved' ? 'solved' : 'open';
  const id = ticketId ?? (listed.find(entry => entry.status === wanted) ?? listed[0])?.id ?? '';
  const ticket = toTicketPage(
    useAnswer(SupportTicketDocument, { organizationSlug: organization, ticketId: id }),
    nectar.now,
  );
  const [reply, setReply] = useState<string>(
    state === 'replying' || state === 'sending' || state === 'couldn’t send' ? text.reply : '',
  );
  const [progress, setProgress] = useState<'open' | 'sending' | 'error'>(
    state === 'sending' ? 'sending' : state === 'couldn’t send' ? 'error' : 'open',
  );
  const loading = state === 'loading';

  const sendReply = () => {
    if (!reply.trim()) {
      return;
    }
    setProgress('sending');
    window.setTimeout(() => {
      const refused = send(ReplyToSupportTicketDocument, {
        input: { organizationSlug: organization, ticketId: id, body: reply.trim() },
      });
      if (refused) {
        setProgress('error');
        return;
      }
      setReply('');
      setProgress('open');
    }, 900);
  };

  return (
    <FixtureShell scope="organization" {...shell} startOn={{ section: 'Support' }}>
      {({ toolbar }) =>
        state === 'not found' || !ticket ? (
          <PageWide
            toolbar={toolbar}
            head={
              <PageHead
                titleKind="statement"
                back={back}
                title={text.notFound.title}
                lede={text.notFound.lede}
              />
            }
          >
            {null}
          </PageWide>
        ) : (
          <PageWide
            toolbar={toolbar}
            head={
              <PageHead
                titleKind="statement"
                back={back}
                overline={ticket.overline}
                title={ticket.title}
                lede={ticket.lede}
                loading={loading}
              />
            }
            aside={
              <AboutTicket
                state={loading ? 'loading' : 'default'}
                facts={ticket.facts}
                note={ticket.note}
                labels={{ title: text.about }}
              />
            }
          >
            <TicketThread
              state={loading ? 'loading' : progress}
              messages={ticket.messages}
              reply={reply}
              onReplyChange={setReply}
              onSend={sendReply}
              labels={ticketThreadLabels}
            />
          </PageWide>
        )
      }
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Support ticket, on Page / Wide with About ticket in the aside: one of nectar's
 * tickets, the newest open one or, for `solved`, the newest solved one. Send reply adds the
 * message to the ticket in nectar; a failed send keeps what was typed and offers Try again.
 */
export const SupportTicketScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'open' },
    ...sessionControls,
  }),
  render: ({ state, ...session }) => (
    <Session {...session}>
      <Ticket key={state} state={state} />
    </Session>
  ),
});
