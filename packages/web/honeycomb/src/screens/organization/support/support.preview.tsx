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
import { nectar, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import {
  CreateSupportTicketDocument,
  SupportAccessDocument,
  SupportTicketsDocument,
  toTickets,
} from '../../../fixtures/queries/support';
import {
  support,
  ticketRow,
  ticketsBlockLabels,
  type TicketPriority,
} from '../../../fixtures/support';
import { useNewTicketForm } from '../../../fixtures/use-new-ticket-form';
import { FixtureShell, useScreenOrganization, type FixtureLink } from '../../fixture-shell';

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
type Sent = { subject: string; body: string; priority: TicketPriority };

const text = support;

function NewTicketFields({
  form,
  onCancel,
  onSent,
}: {
  form: FormName;
  onCancel: () => void;
  onSent: (ticket: Sent) => string | void;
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
  const { organization, shell } = useScreenOrganization();
  const variables = { organizationSlug: organization };
  const allowed =
    useAnswer(SupportAccessDocument, variables)?.organizationBySlug
      ?.viewerCanManageSupportTickets !== false;
  const asked = toTickets(useAnswer(SupportTicketsDocument, variables), nectar.now);
  const [retried, setRetried] = useState(false);
  const [writing, setWriting] = useState(newTicket !== 'closed');
  // The control only places the sheet it opens with.
  const [form, setForm] = useState<FormName>(newTicket);
  // The tickets sent from here, which is all an organization drawn without any has.
  const [added, setAdded] = useState<readonly string[]>([]);
  const [status, setStatus] = useState<(typeof statusOrder)[number] | undefined>();
  const [priority, setPriority] = useState<TicketPriority | undefined>();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const start = () => {
    setForm('empty');
    setWriting(true);
  };
  const failed = state === 'couldn’t load' && !retried;
  const noAccess = state === 'no access' || !allowed;
  const locked = noAccess || state === 'no ticket support';
  const tickets = asked
    .filter(ticket => state !== 'none yet' || added.includes(ticket.id))
    .filter(ticket => !status || ticket.status === status)
    .filter(ticket => !priority || ticket.priority === priority);

  return (
    <FixtureShell
      scope="organization"
      {...shell}
      startOn={{ section: 'Support' }}
      action={
        state === 'no ticket support'
          ? undefined
          : noAccess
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
              state === 'no ticket support'
                ? 'unavailable'
                : noAccess
                  ? 'no-access'
                  : state !== 'loading' && !failed && tickets.length === 0 && !status && !priority
                    ? 'empty'
                    : state === 'loading'
                      ? 'loading'
                      : failed
                        ? 'error'
                        : 'list'
            }
            tickets={tickets.map(ticket => ({
              ...ticketRow(ticket),
              ...rowLink?.(ticket.id),
            }))}
            count={tickets.length}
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
                  const answer = nectar.mutate(CreateSupportTicketDocument, {
                    input: {
                      organizationSlug: organization,
                      subject: ticket.subject,
                      description: ticket.body,
                      priority: ticket.priority.toUpperCase() as Uppercase<TicketPriority>,
                    },
                  });
                  const made = answer.data?.supportTicketCreate;
                  if (!made?.ok) {
                    return made?.error?.message ?? answer.errors?.[0]?.message ?? text.form.failed;
                  }
                  setWriting(false);
                  setAdded(now => [...now, made.ok!.supportTicketId]);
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
 * Figma's Screen / Support, on Page / Wide, with nectar's tickets. New ticket opens the sheet
 * (`newTicket` places it); sending makes the ticket in nectar, so it is in the list and has its
 * own page. A role without the permission keeps the page and the action, with the reason on both.
 */
export const SupportScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
    newTicket: { type: 'radio', options: forms, default: 'closed' },
    /** The table's footer, which Figma keeps hidden on this page. */
    more: { type: 'boolean', default: false },
    ...sessionControls,
  }),
  render: ({ viewAs, reset, ...values }) => (
    <Session viewAs={viewAs} reset={reset}>
      <ToastProvider labels={toastLabels}>
        <Support key={`${values.state} ${values.newTicket} ${values.more}`} {...values} />
      </ToastProvider>
    </Session>
  ),
});
