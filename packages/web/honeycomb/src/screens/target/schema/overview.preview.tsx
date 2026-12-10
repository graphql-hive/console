import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner } from '@graphql-hive/honeycomb-primitives';
import { Block } from '../../../components/blocks/block/block';
import type { TypeIndexView } from '../../../components/blocks/schema/type-index';
import { StatGroup } from '../../../components/blocks/stat-group/stat-group';
import { Table } from '../../../components/data/table/table';
import { MenuEmptyState } from '../../../components/floating/menu/menu-panel';
import { ToastProvider } from '../../../components/floating/toast/toast';
import { EmptyState } from '../../../components/layouts/empty-state/empty-state';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { Stack } from '../../../components/layouts/stack/stack';
import { toastLabels } from '../../../fixtures/labels';
import { projectOverview } from '../../../fixtures/project-overview';
import {
  schemaDeprecatedFields,
  schemaNumbers,
  schemaNumbersClean,
  schemaOverview,
  schemaUnusedFields,
  schemaUnusedPreview,
} from '../../../fixtures/schema';
import { fieldColumns, type FieldRow } from '../../../fixtures/tables';
import type { FixtureLink } from '../../fixture-shell';
import {
  SchemaFrame,
  schemaStatuses,
  type SchemaFrameState,
  type SchemaStatus,
} from './schema-frame';

export const nav: NavPath = 'Screens/Target/Schema/Overview';

const states = [
  'default',
  'nothing to flag',
  'no types match',
  'no schema published',
  'no composed schema',
  'loading',
  'couldn’t load',
  'types couldn’t load',
  'legacy v1',
] as const;

type Values = {
  state: (typeof states)[number];
  /** The Status filter the page opens with. */
  status: SchemaStatus;
  /** The rail as one list, or grouped by kind. */
  view: TypeIndexView;
};

type Props = Values & {
  /** Where a type's row goes. Without it a row only marks itself as the one being read. */
  typeLink?: (name: string) => FixtureLink | undefined;
  /** A type was picked in the Type filter. */
  onTypePick?: (name: string) => void;
  onOpenComposition?: () => void;
};

const text = schemaOverview;

type ContentProps = Pick<Props, 'state' | 'onOpenComposition'> & { frame: SchemaFrameState };

function Content({ state, frame, onOpenComposition }: ContentProps): ReactElement {
  const [retried, setRetried] = useState(false);
  const { filters, set } = frame;
  const noSchema = state === 'no schema published' || state === 'no composed schema';
  const loading = state === 'loading';
  const failed = state === 'couldn’t load' && !retried;
  const clean = state === 'nothing to flag';
  const types = frame.types;
  const head = text.heads[clean ? 'clean' : filters.status];
  const noMatch = !noSchema && !loading && types.length === 0;
  const fieldsTable = (label: string, kind: 'unused' | 'deprecated', rows: readonly FieldRow[]) => (
    <Table
      label={label}
      density="compact"
      columns={fieldColumns(kind)}
      rows={rows}
      rowKey={row => row.name}
    />
  );
  const stillCalled = schemaDeprecatedFields.filter(field => field.requests !== 'unused');

  return (
    <>
      {state === 'no schema published' ? (
        <EmptyState title={text.noSchema.title} docsLink={text.noSchema.docsLink}>
          {text.noSchema.text}
        </EmptyState>
      ) : state === 'no composed schema' ? (
        <EmptyState title={text.notComposed.title}>{text.notComposed.text}</EmptyState>
      ) : failed ? (
        <MenuEmptyState
          icon="warning"
          title={text.failed.title}
          action={{ label: text.failed.retry, onClick: () => setRetried(true) }}
        >
          {text.failed.text}
        </MenuEmptyState>
      ) : noMatch ? (
        <MenuEmptyState
          icon="funnel-simple"
          title={text.noMatch.title}
          action={{
            label: text.noMatch.action,
            onClick: () => frame.clear(),
          }}
        >
          {text.noMatch.text}
        </MenuEmptyState>
      ) : (
        <>
          <Stack gap={4}>
            <PageHead
              overline={text.overline}
              title={head.title}
              lede={head.lede}
              loading={loading}
            />
            {state === 'legacy v1' ? (
              <Banner
                tone="warning"
                action={{
                  label: projectOverview.legacy.action,
                  onClick: () => onOpenComposition?.(),
                }}
              >
                {projectOverview.legacy.text}
              </Banner>
            ) : null}
          </Stack>
          <Stack gap={6}>
            <Block variant="tray" label={text.numbers} loading={loading} skeleton="stat">
              <StatGroup items={clean ? schemaNumbersClean : schemaNumbers} />
            </Block>
            {filters.status === 'unused' ? (
              <Block label={text.unused.title}>
                {fieldsTable(text.unused.title, 'unused', schemaUnusedFields)}
              </Block>
            ) : filters.status === 'deprecated' ? (
              <Block label={text.deprecated.all}>
                {fieldsTable(text.deprecated.all, 'deprecated', schemaDeprecatedFields)}
              </Block>
            ) : clean ? null : (
              <>
                <Block
                  label={text.unused.title}
                  link={
                    loading
                      ? undefined
                      : {
                          children: text.unused.seeAll(schemaUnusedFields.length),
                          href: '#unused',
                          onClick: event => {
                            event.preventDefault();
                            set({ status: 'unused' });
                          },
                        }
                  }
                  loading={loading}
                >
                  {fieldsTable(text.unused.title, 'unused', schemaUnusedPreview)}
                </Block>
                <Block
                  variant="panel"
                  label={text.deprecated.title}
                  link={
                    loading
                      ? undefined
                      : {
                          children: text.deprecated.seeAll(schemaDeprecatedFields.length),
                          href: '#deprecated',
                          onClick: event => {
                            event.preventDefault();
                            set({ status: 'deprecated' });
                          },
                        }
                  }
                  loading={loading}
                >
                  {fieldsTable(text.deprecated.title, 'deprecated', stillCalled.slice(0, 4))}
                </Block>
              </>
            )}
          </Stack>
        </>
      )}
    </>
  );
}

export function Overview({
  state,
  status,
  view,
  typeLink,
  onTypePick,
  onOpenComposition,
}: Props): ReactElement {
  return (
    <SchemaFrame
      status={status}
      view={view}
      fields={state === 'no types match' ? ['legacyTotals'] : []}
      noSchema={state === 'no schema published' || state === 'no composed schema'}
      loading={state === 'loading'}
      typesFailed={state === 'types couldn’t load'}
      typeLink={typeLink}
      onTypePick={onTypePick}
    >
      {frame => <Content state={state} frame={frame} onOpenComposition={onOpenComposition} />}
    </SchemaFrame>
  );
}

export function SchemaOverview(props: Props): ReactElement {
  return (
    <ToastProvider labels={toastLabels}>
      <Overview {...props} />
    </ToastProvider>
  );
}

/**
 * Figma's Screen / Schema / Overview, on Page / Rail: the filter row and Reference or SDL in the
 * bar, the type index in the rail, and a headline over the schema's numbers and its unused and
 * deprecated fields. `status` is the Status filter the page opens with; See all sets it too.
 * Field, Subgraph and Metadata narrow the rail and leave the content as it is, which Figma doesn't
 * draw. `nothing to flag` and `loading` aren't drawn either. Rows and the Type filter mark a type
 * as the one being read until the type page exists, and SDL does nothing yet.
 */
export const SchemaOverviewScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
    status: { type: 'radio', options: schemaStatuses, default: 'all' },
    view: { type: 'radio', options: ['list', 'grouped'], default: 'list' },
  }),
  render: values => (
    <SchemaOverview key={`${values.state} ${values.status} ${values.view}`} {...values} />
  ),
});
