import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { TableBlock } from '../../../components/blocks/table-block/table-block';
import type { TableSort } from '../../../components/data/table/table';
import { PageWide } from '../../../components/layouts/page/page';
import { insightsListHeads, insightsWords } from '../../../fixtures/insights';
import { clearLabel, operationsBlockLabels, showMore } from '../../../fixtures/labels';
import { Session, sessionControls } from '../../../fixtures/nectar';
import { toOperationRows } from '../../../fixtures/queries/insights';
import { operationColumns, operationKey } from '../../../fixtures/tables';
import { FixtureShell } from '../../fixture-shell';
import {
  blockState,
  InsightsHead,
  insightsStates,
  useBlockStyle,
  useInsights,
  type InsightsHostProps,
  type InsightsState,
} from './insights';
import { sortOperations } from './operations';

export const nav: NavPath = 'Screens/Target/Insights/Operations';

type Props = InsightsHostProps & { state: InsightsState };

const text = insightsListHeads;
const step = 25;
const noop = () => undefined;

export function InsightsOperations({ state: forced, links, ...host }: Props): ReactElement {
  const { place, bar, range, stats, state, retry } = useInsights({ ...host, links, state: forced });
  const style = useBlockStyle('tray');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<TableSort>({ key: 'requests', direction: 'desc' });
  const [shown, setShown] = useState(step);

  const nothing = state === 'nothing matches';
  const found = query.trim().toLowerCase();
  const operations = toOperationRows(stats);
  const rows = sortOperations(
    operations.filter(row => operationKey(row).toLowerCase().includes(found)),
    sort,
  );
  const more = Math.min(step, rows.length - shown);

  return (
    <FixtureShell
      scope="target"
      {...place.shell}
      startOn={{ section: 'Insights', page: 'Operations' }}
    >
      {({ toolbar }) => (
        <PageWide
          toolbar={toolbar}
          head={
            <InsightsHead
              state={state}
              title={insightsWords.operationsTitle(operations.length, range)}
              lede={insightsWords.operationsLede(place.target)}
              nothing={insightsWords.nothing(range)}
              couldntLoad={text.couldntLoad}
            />
          }
          bar={bar}
        >
          <TableBlock
            {...style}
            state={nothing ? 'none' : blockState(state)}
            density="comfortable"
            search={{
              value: query,
              onValueChange: value => {
                setQuery(value);
                setShown(step);
              },
              label: text.search,
              placeholder: text.search,
              clearLabel,
            }}
            columns={operationColumns()}
            rows={rows.slice(0, shown)}
            rowKey={operationKey}
            rowHref={row => links?.operation?.(operationKey(row)).href ?? '#'}
            rowRender={row => links?.operation?.(operationKey(row)).render}
            sort={sort}
            onSortChange={setSort}
            empty={{ message: text.noOperation(query.trim()) }}
            tableFooter={
              rows.length > 0
                ? {
                    text: showMore.showing(Math.min(shown, rows.length), rows.length),
                    action:
                      more > 0
                        ? { label: showMore.more(more), onClick: () => setShown(shown + more) }
                        : undefined,
                  }
                : undefined
            }
            labels={operationsBlockLabels}
            onRetry={retry}
            onEditFilter={noop}
          />
        </PageWide>
      )}
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Insights / Operations, on Page / Wide, from nectar: every operation the
 * target's clients sent in the bar's range and filters, 25 at a time. The field narrows them by name or hash, a heading sorts them,
 * and a row opens the operation.
 */
export const Operations = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: insightsStates, default: 'default' },
    ...sessionControls,
  }),
  render: ({ state, ...session }) => (
    <Session {...session}>
      <InsightsOperations key={state} state={state} />
    </Session>
  ),
});
