import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { BarsBlock } from '../../../components/blocks/bars-block/bars-block';
import type { BarEntry } from '../../../components/data/bars/bars';
import { PageWide } from '../../../components/layouts/page/page';
import {
  insightsClients,
  insightsListHeads,
  type InsightsClient,
} from '../../../fixtures/insights';
import { clientsBlockLabels, clientsGrouping, showMore } from '../../../fixtures/labels';
import { FixtureShell } from '../../fixture-shell';
import {
  blockState,
  InsightsHead,
  insightsStates,
  useBlockStyle,
  useInsightsBar,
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

const percent = (share: number) =>
  `${share < 0.02 ? (share * 100).toFixed(1) : Math.round(share * 100)}%`;

const older = (count: number) =>
  count === 0 ? '' : ` · ${count} older ${count === 1 ? 'version' : 'versions'}`;

// The newest version's part of a client's requests is made up: the fixtures only hold the client's.
const newest = ({ older: count, share }: InsightsClient) => share / (1 + count * 0.25);

export function InsightsClients({ state, view, links, ...host }: Props): ReactElement {
  const { bar } = useInsightsBar({ ...host, links });
  const style = useBlockStyle('open');
  const [retried, setRetried] = useState(false);
  const [grouping, setGrouping] = useState<string>(view);
  const [all, setAll] = useState(false);

  const rest = insightsClients.length - first;
  const items: BarEntry[] = insightsClients.slice(0, all ? undefined : first).map(client => ({
    label: client.name,
    ...(grouping === 'versions'
      ? { detail: client.version, value: percent(newest(client)), share: newest(client) }
      : {
          sub: `${client.version}${older(client.older)}`,
          value: percent(client.share),
          share: client.share,
        }),
    href: '#',
    ...links?.client?.(client.name),
  }));

  return (
    <FixtureShell scope="target" startOn={{ section: 'Insights', page: 'Clients' }}>
      {({ toolbar }) => (
        <PageWide
          toolbar={toolbar}
          head={
            <InsightsHead
              state={state === 'couldn’t load' && retried ? 'default' : state}
              title={text.clients.title}
              lede={text.clients.lede}
              nothing={text.nothing}
              couldntLoad={text.couldntLoad}
            />
          }
          bar={bar}
        >
          <BarsBlock
            {...style}
            state={state === 'nothing matches' ? 'empty' : blockState(state, retried)}
            items={items}
            grouping={{
              'aria-label': clientsGrouping.label,
              value: grouping,
              onValueChange: setGrouping,
              options: clientsGrouping.options,
            }}
            more={all ? undefined : { label: showMore.more(rest), onClick: () => setAll(true) }}
            labels={clientsBlockLabels}
            onRetry={() => setRetried(true)}
          />
        </PageWide>
      )}
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Insights / Clients, on Page / Wide: every client that sent a request in the
 * range, by its share. The switch groups the bars by client or by version, Show more adds the
 * rest, and a client's name opens its page.
 */
export const Clients = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: insightsStates, default: 'default' },
    view: { type: 'radio', options: groupings, default: 'clients' },
  }),
  render: values => <InsightsClients key={`${values.state}-${values.view}`} {...values} />,
});
