import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { BarsBlock } from '../../../components/blocks/bars-block/bars-block';
import { PageWide } from '../../../components/layouts/page/page';
import { insightsListHeads, insightsWords } from '../../../fixtures/insights';
import { clientsBlockLabels, clientsGrouping, showMore } from '../../../fixtures/labels';
import { Session, sessionControls } from '../../../fixtures/nectar';
import { toClientBars } from '../../../fixtures/queries/insights';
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

export const nav: NavPath = 'Screens/Target/Insights/Clients';

const groupings = ['clients', 'versions'] as const;

type Props = InsightsHostProps & {
  state: InsightsState;
  /** How the block opens: one bar a client, or one a client's newest version. */
  view: (typeof groupings)[number];
};

const text = insightsListHeads;
const first = 12;

export function InsightsClients({ state: forced, view, links, ...host }: Props): ReactElement {
  const { place, bar, range, stats, state, retry } = useInsights({ ...host, links, state: forced });
  const style = useBlockStyle('open');
  const [grouping, setGrouping] = useState<string>(view);
  const [all, setAll] = useState(false);

  const bars = toClientBars(stats, grouping);
  const rest = bars.length - first;
  const top = toClientBars(stats, 'clients')[0];
  const items = bars.slice(0, all ? undefined : first).map(client => ({
    ...client,
    href: '#',
    ...links?.client?.(client.label),
  }));

  return (
    <FixtureShell
      scope="target"
      {...place.shell}
      startOn={{ section: 'Insights', page: 'Clients' }}
    >
      {({ toolbar }) => (
        <PageWide
          toolbar={toolbar}
          head={
            <InsightsHead
              state={state}
              title={insightsWords.clientsTitle(
                bars.length,
                range,
                top && bars.length > 1 ? { name: top.label, share: String(top.value) } : undefined,
              )}
              lede={insightsWords.clientsLede(place.target)}
              nothing={insightsWords.nothing(range)}
              couldntLoad={text.couldntLoad}
            />
          }
          bar={bar}
        >
          <BarsBlock
            {...style}
            state={state === 'nothing matches' ? 'empty' : blockState(state)}
            items={items}
            grouping={{
              'aria-label': clientsGrouping.label,
              value: grouping,
              onValueChange: setGrouping,
              options: clientsGrouping.options,
            }}
            more={
              all || rest <= 0
                ? undefined
                : { label: showMore.more(rest), onClick: () => setAll(true) }
            }
            labels={clientsBlockLabels}
            onRetry={retry}
          />
        </PageWide>
      )}
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Insights / Clients, on Page / Wide, from nectar: every client that sent a
 * request in the bar's range and filters, by its share. The switch groups the bars by client or by version, Show more adds the
 * rest, and a client's name opens its page.
 */
export const Clients = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: insightsStates, default: 'default' },
    view: { type: 'radio', options: groupings, default: 'clients' },
    ...sessionControls,
  }),
  render: ({ state, view, ...session }) => (
    <Session {...session}>
      <InsightsClients key={`${state}-${view}`} state={state} view={view} />
    </Session>
  ),
});
