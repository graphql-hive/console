import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import { SchemaNotifications } from '../../../../components/blocks/notifications/schema-notifications';
import { SchemaNotificationsForm } from '../../../../components/forms/schema-notifications-form/schema-notifications-form';
import { PageHead } from '../../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../../components/layouts/page/page';
import { toastLabels } from '../../../../fixtures/labels';
import {
  chosenChannels,
  schemaNotifications,
  usableChannels,
} from '../../../../fixtures/schema-notifications';
import { FixtureShell, type FixtureLink } from '../../../fixture-shell';

export const nav: NavPath = 'Screens/Target/Schema/Notifications';

const states = [
  'default',
  'none chosen',
  'no usable channels',
  'view only',
  'loading',
  'couldn’t load',
] as const;
const forms = ['closed', 'open', 'couldn’t save'] as const;

type Props = {
  state: (typeof states)[number];
  /** The Choose channels form. */
  form?: (typeof forms)[number];
  /** Where a channel's row goes, by its id. */
  channelLink?: (id: string) => FixtureLink;
  /** Where Notification channels in the form goes. */
  channelsLink?: FixtureLink;
};

const text = schemaNotifications;

export function SchemaNotificationsPage({
  state,
  form = 'closed',
  channelLink,
  channelsLink,
}: Props): ReactElement {
  const toasts = useToast();
  const [retried, setRetried] = useState(false);
  const loading = state === 'loading';
  const failed = state === 'couldn’t load' && !retried;
  const viewOnly = state === 'view only';
  const usable = state === 'no usable channels' ? [] : usableChannels;

  const [chosen, setChosen] = useState<string[]>(
    state === 'none chosen' || state === 'no usable channels' ? [] : chosenChannels,
  );
  const [ticked, setTicked] = useState(chosen);
  const [open, setOpen] = useState(form !== 'closed');
  const [busy, setBusy] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  const rows = usable.filter(channel => chosen.includes(channel.id));
  const failing = rows.filter(channel => channel.failing).length;

  const save = () => {
    setBusy(true);
    setSaveFailed(false);
    // Nothing is sent: the save ends after a moment.
    window.setTimeout(() => {
      setBusy(false);
      if (form === 'couldn’t save') {
        setSaveFailed(true);
        return;
      }
      setChosen(ticked);
      setOpen(false);
      toasts.add({ tone: 'success', title: text.done });
    }, 700);
  };

  return (
    <FixtureShell
      scope="target"
      startOn={{ section: 'Schema', page: 'Notifications' }}
      action={
        failed
          ? undefined
          : viewOnly || loading
            ? {
                label: text.choose,
                disabled: true,
                disabledReason: viewOnly ? text.cantChoose : undefined,
                onClick: () => {},
              }
            : {
                label: text.choose,
                form: {
                  label: text.form.title,
                  open,
                  onOpenChange: next => {
                    if (busy) {
                      return;
                    }
                    setTicked(chosen);
                    setSaveFailed(false);
                    setOpen(next);
                  },
                  content: (
                    <SchemaNotificationsForm
                      channels={usable}
                      value={ticked}
                      onValueChange={setTicked}
                      link={{ label: text.channelsLink, href: '#', ...channelsLink }}
                      error={saveFailed ? text.failedSave : undefined}
                      busy={busy}
                      onCancel={() => setOpen(false)}
                      onSubmit={save}
                      labels={text.form}
                    />
                  ),
                },
              }
      }
    >
      {({ toolbar }) => (
        <PageWide
          toolbar={toolbar}
          head={
            <PageHead
              titleKind="statement"
              title={text.headline(rows.length, failing)}
              lede={text.lede(loading ? 1 : rows.length)}
              docsLink={{ kind: 'external', target: '_blank', rel: 'noreferrer', ...text.docs }}
              loading={loading}
            />
          }
        >
          <SchemaNotifications
            state={failed ? 'error' : loading ? 'loading' : 'list'}
            channels={rows.map(({ note: _note, failing: _failing, ...channel }) => ({
              ...channel,
              ...channelLink?.(channel.id),
            }))}
            onRetry={() => setRetried(true)}
            labels={text.table}
          />
        </PageWide>
      )}
    </FixtureShell>
  );
}

export function TargetSchemaNotifications(props: Props): ReactElement {
  return (
    <ToastProvider labels={toastLabels}>
      <SchemaNotificationsPage {...props} />
    </ToastProvider>
  );
}

/**
 * Figma's Screen / Schema notifications, on Page / Wide: the channels that get a message when a
 * publish changes this target's schema. Choose channels opens the form under the action; nothing
 * is sent, and the headline and the table follow the ticks after a moment.
 */
export const SchemaNotificationsScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: states, default: 'default' },
    form: { type: 'radio', options: forms, default: 'closed' },
  }),
  render: values => <TargetSchemaNotifications key={Object.values(values).join('-')} {...values} />,
});
