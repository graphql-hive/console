import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { AboutTicket } from '../../../components/blocks/support/about-ticket';
import { TicketThread, type TicketMessage } from '../../../components/blocks/support/ticket-thread';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { openTicket, solvedTicket, support, ticketThreadLabels } from '../../../fixtures/support';
import { FixtureShell, type FixtureLink } from '../../fixture-shell';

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

export function Ticket({ state, backLink }: Values & { backLink?: FixtureLink }): ReactElement {
  const back = { ...backHere, ...backLink };
  const ticket = state === 'solved' ? solvedTicket : openTicket;
  const [reply, setReply] = useState<string>(
    state === 'replying' || state === 'sending' || state === 'couldn’t send' ? text.reply : '',
  );
  const [sent, setSent] = useState<readonly TicketMessage[]>([]);
  const [progress, setProgress] = useState<'open' | 'sending' | 'error'>(
    state === 'sending' ? 'sending' : state === 'couldn’t send' ? 'error' : 'open',
  );
  const loading = state === 'loading';

  const send = () => {
    if (!reply.trim()) {
      return;
    }
    setProgress('sending');
    window.setTimeout(() => {
      setSent(now => [
        ...now,
        {
          id: `sent-${now.length}`,
          from: 'organization',
          author: text.you,
          time: text.now,
          body: reply.trim(),
        },
      ]);
      setReply('');
      setProgress('open');
    }, 900);
  };

  return (
    <FixtureShell scope="organization" startOn={{ section: 'Support' }}>
      {({ toolbar }) =>
        state === 'not found' ? (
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
              messages={[...ticket.messages, ...sent]}
              reply={reply}
              onReplyChange={setReply}
              onSend={send}
              labels={ticketThreadLabels}
            />
          </PageWide>
        )
      }
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Support ticket, on Page / Wide with About ticket in the aside. Send reply
 * adds the message to the conversation; a failed send keeps what was typed and offers Try again.
 */
export const SupportTicketScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'open' },
  }),
  render: values => <Ticket key={values.state} {...values} />,
});
