import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  Banner,
  Dialog,
  Field,
  Input,
  Text,
  ToastProvider,
  useToast,
} from '@graphql-hive/honeycomb-primitives';
import { StatsBlock } from '../../../components/blocks/insights/stats-block';
import { TableBlock } from '../../../components/blocks/table-block/table-block';
import { EmptyState } from '../../../components/layouts/empty-state/empty-state';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { savedFiltersText } from '../../../fixtures/insights-pages';
import { savedFiltersBlockLabels, statsBlockLabels, toastLabels } from '../../../fixtures/labels';
import { nectar, send, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import { lastWeek } from '../../../fixtures/queries/format';
import { InsightsBarDocument, toBarOptions } from '../../../fixtures/queries/insights';
import {
  DeleteSavedFilterDocument,
  SavedFiltersDocument,
  savedFiltersOf,
  toInsightsFilters,
  toSavedFilterRows,
  toSavedFiltersLede,
  toSavedFilterStats,
  UpdateSavedFilterDocument,
} from '../../../fixtures/queries/insights-saved-filters';
import { useSavedFiltersTable } from '../../../fixtures/saved-filters-table';
import type { SavedFilterRow } from '../../../fixtures/tables';
import { FixtureShell, useScreenPlace, type FixtureLink } from '../../fixture-shell';
import { useBlockStyle } from './insights';
import type { InsightsFilters } from './insights-bar';

export const nav: NavPath = 'Screens/Target/Insights/SavedFilters';

const states = [
  'default',
  'a filter open',
  'view only',
  'none yet',
  'loading',
  'couldn’t load',
] as const;
const dialogs = ['none', 'rename', 'delete'] as const;

type Props = {
  state: (typeof states)[number];
  /** The dialog the page opens with, on the first filter that allows it. */
  dialog?: (typeof dialogs)[number];
  /** Opens the main Insights page, from the empty state. */
  onOpenInsights?: () => void;
  /** Where View in Insights goes: the main page narrowed to what that filter keeps. */
  viewLink?: (id: string, filters: InsightsFilters) => FixtureLink;
  /** Where Create alert goes: a new alert rule on that filter. */
  alertLink?: (id: string) => FixtureLink;
};

const text = savedFiltersText;

export function SavedFilters({
  state: forced,
  dialog = 'none',
  onOpenInsights,
  viewLink,
  alertLink,
}: Props): ReactElement {
  const toasts = useToast();
  const place = useScreenPlace('target');
  const reference = {
    bySelector: {
      organizationSlug: place.organization,
      projectSlug: place.project,
      targetSlug: place.target,
    },
  };
  const target = useAnswer(SavedFiltersDocument, { target: reference })?.target;
  const saved = savedFiltersOf(target);
  // What the last 7 days hold, for a filter that leaves some clients or operations out.
  const offered = toBarOptions(
    useAnswer(InsightsBarDocument, {
      organizationSlug: place.organization,
      target: reference,
      period: lastWeek(nectar.now),
    })?.target,
  );
  const rows = toSavedFilterRows(target);
  const [retried, setRetried] = useState(false);
  const [renaming, setRenaming] = useState<SavedFilterRow | undefined>(
    dialog === 'rename' ? rows[0] : undefined,
  );
  const [name, setName] = useState(renaming?.name ?? '');
  const [deleting, setDeleting] = useState<SavedFilterRow | undefined>(
    dialog === 'delete' ? rows.find(row => !row.usedBy) : undefined,
  );
  // Someone who may not share a filter may not change the shared ones either.
  const viewOnly = forced === 'view only' || target?.viewerCanShareSavedFilter === false;
  const state =
    forced === 'default' || (forced === 'couldn’t load' && retried)
      ? !target
        ? 'couldn’t load'
        : 'default'
      : forced;
  const styles = { summary: useBlockStyle('tray'), filters: useBlockStyle('tray') };

  const table = useSavedFiltersTable({
    rows,
    open: state === 'a filter open' ? rows[0]?.id : undefined,
    viewOnly,
    viewLink: row => {
      const kept = saved.find(filter => filter.id === row.id);
      return {
        href: '#',
        ...(kept ? viewLink?.(row.id, toInsightsFilters(kept.filters, offered)) : {}),
      };
    },
    alertLink: row => ({ href: '#', ...alertLink?.(row.id) }),
    onRename: row => {
      setName(row.name);
      setRenaming(row);
    },
    onDelete: setDeleting,
    onSave: row => toasts.add({ tone: 'success', title: text.saved(row.name) }),
  });

  const trimmed = name.trim();
  const taken = rows.some(row => row.id !== renaming?.id && row.name === trimmed);
  const rename = () => {
    const refused = renaming
      ? send(UpdateSavedFilterDocument, {
          input: { target: reference, id: renaming.id, name: trimmed },
        })
      : undefined;
    setRenaming(undefined);
    toasts.add(
      refused
        ? { tone: 'danger', title: refused }
        : { tone: 'success', title: text.rename.done(trimmed) },
    );
  };
  const remove = () => {
    const refused = deleting
      ? send(DeleteSavedFilterDocument, { input: { target: reference, id: deleting.id } })
      : undefined;
    toasts.add(
      refused
        ? { tone: 'danger', title: refused }
        : { tone: 'success', title: text.delete.done(deleting?.name ?? '') },
    );
    setDeleting(undefined);
  };

  const loading = state === 'loading';
  const failed = state === 'couldn’t load';
  const none = state === 'none yet' || (target != null && rows.length === 0);

  return (
    <FixtureShell
      scope="target"
      {...place.shell}
      startOn={{ section: 'Insights', page: 'Saved filters' }}
    >
      {({ toolbar }) =>
        none ? (
          <PageWide toolbar={toolbar}>
            <EmptyState
              size="page"
              title={text.none.title}
              action={{ label: text.none.action, onClick: onOpenInsights ?? (() => undefined) }}
            >
              {text.none.text}
            </EmptyState>
          </PageWide>
        ) : (
          <PageWide
            toolbar={toolbar}
            head={
              <PageHead
                titleKind="name"
                title={text.title}
                lede={
                  failed ? text.couldntLoad.lede : loading ? undefined : toSavedFiltersLede(target)
                }
              />
            }
          >
            {failed ? (
              <Banner
                tone="danger"
                lead={text.couldntLoad.lead}
                action={{ label: text.couldntLoad.retry, onClick: () => setRetried(true) }}
              >
                {text.couldntLoad.text}
              </Banner>
            ) : (
              <>
                {viewOnly ? <Banner tone="info">{text.viewOnly}</Banner> : null}
                <StatsBlock
                  {...styles.summary}
                  state={loading ? 'loading' : 'populated'}
                  items={toSavedFilterStats(target)}
                  labels={statsBlockLabels(text.summary)}
                />
                <TableBlock
                  {...table}
                  {...styles.filters}
                  state={loading ? 'loading' : 'populated'}
                  loadingRows={4}
                  count={loading ? undefined : rows.length}
                  labels={savedFiltersBlockLabels}
                />
              </>
            )}
            <Dialog
              open={renaming !== undefined}
              onOpenChange={next => (next ? undefined : setRenaming(undefined))}
              title={text.rename.title(renaming?.name ?? '')}
              actions={[
                {
                  label: text.rename.cancel,
                  variant: 'secondary',
                  onClick: () => setRenaming(undefined),
                },
                {
                  label: text.rename.submit,
                  variant: 'primary',
                  disabled: trimmed === '' || taken || trimmed === renaming?.name,
                  onClick: rename,
                },
              ]}
            >
              <Field label={text.rename.field} error={taken ? text.rename.taken : undefined}>
                <Input
                  invalid={taken ? true : undefined}
                  value={name}
                  autoComplete="off"
                  onChange={event => setName(event.currentTarget.value)}
                />
              </Field>
            </Dialog>
            <Dialog
              open={deleting !== undefined}
              alert
              onOpenChange={next => (next ? undefined : setDeleting(undefined))}
              title={text.delete.title(deleting?.name ?? '')}
              actions={[
                {
                  label: text.delete.cancel,
                  variant: 'secondary',
                  onClick: () => setDeleting(undefined),
                },
                { label: text.delete.submit, variant: 'danger', onClick: remove },
              ]}
            >
              <Text variant="body-dense" tone="secondary">
                {text.delete.text}
              </Text>
            </Dialog>
          </PageWide>
        )
      }
    </FixtureShell>
  );
}

export function TargetSavedFilters(props: Props): ReactElement {
  return (
    <ToastProvider labels={toastLabels}>
      <SavedFilters {...props} />
    </ToastProvider>
  );
}

/**
 * Figma's Screen / Insights / Saved filters, on Page / Wide, with nectar's saved filters of the
 * target the shell is in. A row
 * opens its editor under it, and its menu views it in Insights, starts an alert on it, renames it
 * or deletes it. A filter an alert uses can't be deleted, and someone without the permission can't
 * change the shared ones.
 */
export const SavedFiltersScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: states, default: 'default' },
    dialog: { type: 'radio', options: dialogs, default: 'none' },
    ...sessionControls,
  }),
  render: ({ state, dialog, ...session }) => (
    <Session {...session}>
      <TargetSavedFilters key={`${state}-${dialog}`} state={state} dialog={dialog} />
    </Session>
  ),
});
