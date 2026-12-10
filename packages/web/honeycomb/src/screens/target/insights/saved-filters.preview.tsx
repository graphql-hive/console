import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner, Input, Text } from '@graphql-hive/honeycomb-primitives';
import { StatsBlock } from '../../../components/blocks/insights/stats-block';
import { TableBlock } from '../../../components/blocks/table-block/table-block';
import { Dialog } from '../../../components/floating/dialog/dialog';
import { ToastProvider, useToast } from '../../../components/floating/toast/toast';
import { Field } from '../../../components/forms/field/field';
import { EmptyState } from '../../../components/layouts/empty-state/empty-state';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { savedFiltersText } from '../../../fixtures/insights-pages';
import { savedFiltersBlockLabels, statsBlockLabels, toastLabels } from '../../../fixtures/labels';
import { useSavedFiltersTable } from '../../../fixtures/saved-filters-table';
import { statGroups } from '../../../fixtures/stats';
import { savedFilterRows, type SavedFilterRow } from '../../../fixtures/tables';
import { FixtureShell, type FixtureLink } from '../../fixture-shell';
import { useBlockStyle } from './insights';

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
  /** Where View in Insights goes: the main page with that filter on. */
  viewLink?: (id: string) => FixtureLink;
  /** Where Create alert goes: a new alert rule on that filter. */
  alertLink?: (id: string) => FixtureLink;
};

const text = savedFiltersText;
// Stands in for the request.
const wait = 700;

export function SavedFilters({
  state,
  dialog = 'none',
  onOpenInsights,
  viewLink,
  alertLink,
}: Props): ReactElement {
  const toasts = useToast();
  const [rows, setRows] = useState(savedFilterRows);
  const [retried, setRetried] = useState(false);
  const [renaming, setRenaming] = useState<SavedFilterRow | undefined>(
    dialog === 'rename' ? savedFilterRows[0] : undefined,
  );
  const [name, setName] = useState(renaming?.name ?? '');
  const [deleting, setDeleting] = useState<SavedFilterRow | undefined>(
    dialog === 'delete' ? savedFilterRows.find(row => !row.usedBy) : undefined,
  );
  const [busy, setBusy] = useState(false);
  const styles = { summary: useBlockStyle('tray'), filters: useBlockStyle('tray') };

  const table = useSavedFiltersTable({
    rows,
    open: state === 'a filter open' ? 'checkout' : undefined,
    viewOnly: state === 'view only',
    viewLink: row => ({ href: '#', ...viewLink?.(row.id) }),
    alertLink: row => ({ href: '#', ...alertLink?.(row.id) }),
    onRename: row => {
      setName(row.name);
      setRenaming(row);
    },
    onDelete: setDeleting,
    onSave: row => toasts.add({ tone: 'success', title: text.saved(row.name) }),
  });

  const later = (done: () => void) => {
    setBusy(true);
    window.setTimeout(() => {
      setBusy(false);
      done();
    }, wait);
  };
  const trimmed = name.trim();
  const taken = rows.some(row => row.id !== renaming?.id && row.name === trimmed);
  const rename = () =>
    later(() => {
      setRows(rows.map(row => (row.id === renaming?.id ? { ...row, name: trimmed } : row)));
      setRenaming(undefined);
      toasts.add({ tone: 'success', title: text.rename.done(trimmed) });
    });
  const remove = () =>
    later(() => {
      setRows(rows.filter(row => row.id !== deleting?.id));
      toasts.add({ tone: 'success', title: text.delete.done(deleting?.name ?? '') });
      setDeleting(undefined);
    });

  const loading = state === 'loading';
  const failed = state === 'couldn’t load' && !retried;
  const none = state === 'none yet' || rows.length === 0;

  return (
    <FixtureShell scope="target" startOn={{ section: 'Insights', page: 'Saved filters' }}>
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
                lede={failed ? text.couldntLoad.lede : loading ? undefined : text.lede}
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
                {state === 'view only' ? <Banner tone="info">{text.viewOnly}</Banner> : null}
                <StatsBlock
                  {...styles.summary}
                  state={loading ? 'loading' : 'populated'}
                  items={statGroups['saved-filters']!}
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
              onOpenChange={next => (next || busy ? undefined : setRenaming(undefined))}
              title={text.rename.title(renaming?.name ?? '')}
              actions={[
                {
                  label: text.rename.cancel,
                  variant: 'secondary',
                  disabled: busy,
                  onClick: () => setRenaming(undefined),
                },
                {
                  label: text.rename.submit,
                  variant: 'primary',
                  disabled: busy || trimmed === '' || taken || trimmed === renaming?.name,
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
              onOpenChange={next => (next || busy ? undefined : setDeleting(undefined))}
              title={text.delete.title(deleting?.name ?? '')}
              actions={[
                {
                  label: text.delete.cancel,
                  variant: 'secondary',
                  disabled: busy,
                  onClick: () => setDeleting(undefined),
                },
                { label: text.delete.submit, variant: 'danger', disabled: busy, onClick: remove },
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
 * Figma's Screen / Insights / Saved filters, on Page / Wide: the filters saved on a target. A row
 * opens its editor under it, and its menu views it in Insights, starts an alert on it, renames it
 * or deletes it. A filter an alert uses can't be deleted, and someone without the permission can't
 * change the shared ones.
 */
export const SavedFiltersScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: states, default: 'default' },
    dialog: { type: 'radio', options: dialogs, default: 'none' },
  }),
  render: values => <TargetSavedFilters key={`${values.state}-${values.dialog}`} {...values} />,
});
