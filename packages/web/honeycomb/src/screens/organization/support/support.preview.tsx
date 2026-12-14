import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import { TicketsBlock } from '../../../components/blocks/support/tickets-block';
import { FilterMenu } from '../../../components/filters/filter-menu/filter-menu';
import { Sheet } from '../../../components/floating/sheet/sheet';
import { NewTicketForm } from '../../../components/forms/new-ticket-form/new-ticket-form';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { filterRowLabels, sheetLabels, toastLabels } from '../../../fixtures/labels';
import {
  support,
  supportTickets,
  ticketRow,
  ticketsBlockLabels,
  type SupportTicket,
  type TicketPriority,
} from '../../../fixtures/support';
import { useNewTicketForm } from '../../../fixtures/use-new-ticket-form';
import { FixtureShell, type FixtureLink } from '../../fixture-shell';

export const nav: NavPath = 'Screens/Organization/Support/Support';

const states = [
  'default',
  'none yet',
  'loading',
  'couldn’t load',
  'no access',
  'no ticket support',
] as const;
const forms = [
  'closed',
  'empty',
  'filled',
  'invalid',
  'couldn’t send',
  'sending',
  'from an error',
] as const;
const statusOrder = ['open', 'solved'] as const;
const priorityOrder = ['urgent', 'high', 'normal'] as const;

type FormName = (typeof forms)[number];
type Values = { state: (typeof states)[number]; newTicket: FormName; more: boolean };
type Sent = { subject: string; priority: TicketPriority };

const text = support;

function NewTicketFields({
  form,
  onCancel,
  onSent,
}: {
  form: FormName;
  onCancel: () => void;
  onSent: (ticket: Sent) => void;
}): ReactElement {
  const props = useNewTicketForm({
    filled: form === 'filled' || form === 'couldn’t send' || form === 'sending',
    checked: form === 'invalid',
    fails: form === 'couldn’t send',
    busy: form === 'sending',
    fromError: form === 'from an error',
    onCancel,
    onSent,
  });
  return <NewTicketForm {...props} />;
}

export function Support({
  state,
  newTicket,
  more,
  rowLink,
}: Values & { rowLink?: (id: string) => FixtureLink }): ReactElement {
  const toasts = useToast();
  const [retried, setRetried] = useState(false);
  const [writing, setWriting] = useState(newTicket !== 'closed');
  // The control only places the sheet it opens with.
  const [form, setForm] = useState<FormName>(newTicket);
  const [added, setAdded] = useState<readonly SupportTicket[]>([]);
  const [status, setStatus] = useState<(typeof statusOrder)[number] | undefined>();
  const [priority, setPriority] = useState<TicketPriority | undefined>();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const start = () => {
    setForm('empty');
    setWriting(true);
  };
  const failed = state === 'couldn’t load' && !retried;
  const locked = state === 'no access' || state === 'no ticket support';
  const tickets = [...added, ...supportTickets]
    .filter(ticket => !status || ticket.status === status)
    .filter(ticket => !priority || ticket.priority === priority);

  return (
    <FixtureShell
      scope="organization"
      startOn={{ section: 'Support' }}
      action={
        state === 'no ticket support'
          ? undefined
          : state === 'no access'
            ? {
                label: text.newTicket,
                disabled: true,
                disabledReason: text.noPermission,
                onClick: () => {},
              }
            : { label: text.newTicket, onClick: start }
      }
    >
      {({ toolbar }) => (
        <PageWide
          toolbar={toolbar}
          head={
            <PageHead
              titleKind="name"
              overline={text.overline}
              title={text.title}
              lede={text.lede}
            />
          }
        >
          <TicketsBlock
            state={
              state === 'none yet' && added.length === 0
                ? 'empty'
                : state === 'loading'
                  ? 'loading'
                  : failed
                    ? 'error'
                    : state === 'no access'
                      ? 'no-access'
                      : state === 'no ticket support'
                        ? 'unavailable'
                        : 'list'
            }
            tickets={(state === 'none yet' ? added : tickets).map(ticket => ({
              ...ticketRow(ticket),
              ...rowLink?.(ticket.id),
            }))}
            count={state === 'none yet' ? added.length : tickets.length}
            showing={more && !status && !priority ? text.showing : undefined}
            // Figma draws the Filter button closed only: this menu is a stand-in.
            filter={{
              labels: filterRowLabels,
              filters: [
                ...(status
                  ? [
                      {
                        id: 'status',
                        name: text.filter.status,
                        value: text.statuses[status],
                        onRemove: () => setStatus(undefined),
                      },
                    ]
                  : []),
                ...(priority
                  ? [
                      {
                        id: 'priority',
                        name: text.filter.priority,
                        value: text.priorities[priority],
                        onRemove: () => setPriority(undefined),
                      },
                    ]
                  : []),
              ],
              menu: {
                kind: 'menu',
                open: menuOpen,
                onOpenChange: setMenuOpen,
                content: (
                  <FilterMenu
                    label={filterRowLabels.row}
                    items={[
                      ...statusOrder.map(entry => ({
                        type: 'action' as const,
                        id: entry,
                        label: text.statuses[entry],
                        current: entry === status,
                        onSelect: () => {
                          setStatus(entry === status ? undefined : entry);
                          setMenuOpen(false);
                        },
                      })),
                      { type: 'divider' as const },
                      ...priorityOrder.map(entry => ({
                        type: 'action' as const,
                        id: entry,
                        label: text.priorities[entry],
                        current: entry === priority,
                        onSelect: () => {
                          setPriority(entry === priority ? undefined : entry);
                          setMenuOpen(false);
                        },
                      })),
                    ]}
                  />
                ),
              },
            }}
            loadingMore={loadingMore}
            onLoadMore={
              more
                ? () => {
                    setLoadingMore(true);
                    window.setTimeout(() => setLoadingMore(false), 900);
                  }
                : undefined
            }
            onCreate={start}
            onRetry={() => setRetried(true)}
            labels={ticketsBlockLabels}
          />
          <Sheet
            fill
            open={writing && !locked}
            onOpenChange={setWriting}
            title={text.form.title}
            description={text.form.description}
            labels={sheetLabels}
          >
            {writing && !locked ? (
              <NewTicketFields
                form={form}
                onCancel={() => setWriting(false)}
                onSent={ticket => {
                  setWriting(false);
                  setAdded(now => [
                    {
                      id: `new-${now.length}`,
                      number: `#${4822 + now.length}`,
                      subject: ticket.subject,
                      openedBy: 'Sam',
                      status: 'open',
                      priority: ticket.priority,
                      updated: text.ticket.now,
                    },
                    ...now,
                  ]);
                  toasts.add({ tone: 'success', title: text.sent });
                }}
              />
            ) : null}
          </Sheet>
        </PageWide>
      )}
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Support, on Page / Wide. New ticket opens the sheet (`newTicket` places it);
 * sending adds the ticket to the list with a toast. A role without the permission keeps the page
 * and the action, with the reason on both.
 */
export const SupportScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
    newTicket: { type: 'radio', options: forms, default: 'closed' },
    /** The table's footer, which Figma keeps hidden on this page. */
    more: { type: 'boolean', default: false },
  }),
  render: values => (
    <ToastProvider labels={toastLabels}>
      <Support key={`${values.state} ${values.newTicket} ${values.more}`} {...values} />
    </ToastProvider>
  ),
});
