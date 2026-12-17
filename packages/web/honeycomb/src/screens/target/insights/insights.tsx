import { useState, type ReactElement } from 'react';
import type { BlockVariant } from '../../../components/blocks/block/block';
import type { DataBlockState } from '../../../components/blocks/block/data-block';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { insightsHead } from '../../../fixtures/insights';
import { nectar, useAnswer } from '../../../fixtures/nectar';
import {
  filterOf,
  InsightsBarDocument,
  InsightsDocument,
  InsightsPreviousDocument,
  periodBefore,
  periodOf,
  rangeWords,
  resolutionOf,
  toBarOptions,
  toCompared,
} from '../../../fixtures/queries/insights';
import { useScreenPlace, type FixtureLink } from '../../fixture-shell';
import {
  InsightsBar,
  noInsightsFilters,
  type InsightsBarProps,
  type InsightsFilters,
  type InsightsPlace,
} from './insights-bar';

export const insightsStates = ['default', 'nothing matches', 'loading', 'couldn’t load'] as const;

export type InsightsState = (typeof insightsStates)[number];

/** Where the Insights pages lead to each other. The host adds the range and filters to each. */
export type InsightsLinks = {
  /** The main page, from an operation's or a client's Back link. */
  overview?: FixtureLink;
  operations?: FixtureLink;
  clients?: FixtureLink;
  savedFilters?: FixtureLink;
  /** An operation's page, by its hash and name: `be42_LatestSchemaVersion`. */
  operation?: (key: string) => FixtureLink;
  /** A client's page, by its name. */
  client?: (name: string) => FixtureLink;
};

/** What every Insights screen takes from its host. */
export type InsightsHostProps = {
  /** The filters. With `onFiltersChange` the host holds them, as a router does in the address. */
  filters?: InsightsFilters;
  onFiltersChange?: (filters: InsightsFilters) => void;
  links?: InsightsLinks;
};

/** The state of every block for a state of the page. */
export const blockState = (state: InsightsState, retried = false): DataBlockState =>
  state === 'loading' ? 'loading' : state === 'couldn’t load' && !retried ? 'error' : 'populated';

/** A block's Card style, kept while the screen is open. */
export const useBlockStyle = (first: BlockVariant) => {
  const [variant, setVariant] = useState<BlockVariant>(first);
  return { variant, onVariantChange: setVariant };
};

type BarOptions = InsightsHostProps &
  Pick<InsightsBarProps, 'operationFilter' | 'clientFilter' | 'compared'> & {
    place: InsightsPlace;
    /** The filters a preview opens with, when the host holds none. */
    start?: Partial<InsightsFilters>;
  };

/** The bar of an Insights page and its filters, held here unless the host holds them. */
export function useInsightsBar({
  filters: given,
  onFiltersChange,
  links,
  start,
  ...bar
}: BarOptions): { bar: ReactElement; filters: InsightsFilters } {
  const [own, setOwn] = useState({ ...noInsightsFilters, ...start });
  const filters = onFiltersChange ? (given ?? noInsightsFilters) : own;
  return {
    filters,
    bar: (
      <InsightsBar
        {...bar}
        filters={filters}
        onFiltersChange={onFiltersChange ?? setOwn}
        manageLink={links?.savedFilters}
      />
    ),
  };
}

type InsightsOptions = Omit<BarOptions, 'place' | 'compared'> & {
  /** The state the preview forces. `default` is whatever nectar answers. */
  state: InsightsState;
  /** What the page is already narrowed to, over the bar's filters: one operation or one client. */
  narrow?: (
    offered: ReturnType<typeof toBarOptions>,
  ) => Partial<Pick<InsightsFilters, 'operations' | 'clients'>>;
};

/**
 * An Insights page on nectar: the target the screen is in, its bar, and the traffic of the bar's
 * period and filters, with the period before for the change figures. A period the plan's retention
 * refuses has no answer, which is the page's couldn't load.
 */
export function useInsights({ state: forced, narrow, ...options }: InsightsOptions) {
  const place = useScreenPlace('target');
  const [own, setOwn] = useState({ ...noInsightsFilters, ...options.start });
  const held = options.onFiltersChange ? (options.filters ?? noInsightsFilters) : own;
  const target = {
    bySelector: {
      organizationSlug: place.organization,
      projectSlug: place.project,
      targetSlug: place.target,
    },
  };
  const period = periodOf(held.range, nectar.now);
  const offered = toBarOptions(
    useAnswer(InsightsBarDocument, { organizationSlug: place.organization, target, period })
      ?.target,
  );
  const filter = filterOf({ ...held, ...narrow?.(offered) });
  const stats = useAnswer(InsightsDocument, { target, period, filter, ...resolutionOf(period) })
    ?.target?.operationsStats;
  const before = useAnswer(InsightsPreviousDocument, {
    target,
    period: periodBefore(period),
    filter,
  })?.target?.operationsStats;
  const { bar, filters } = useInsightsBar({
    ...options,
    filters: held,
    onFiltersChange: options.onFiltersChange ?? setOwn,
    place,
    compared: toCompared(period, before),
  });
  const [retried, setRetried] = useState(false);
  const answered: InsightsState = !stats
    ? 'couldn’t load'
    : stats.totalRequests === 0
      ? 'nothing matches'
      : 'default';
  // Try again clears a forced failure. One nectar answered with stays, as asking again changes nothing.
  const state = forced === 'default' || (forced === 'couldn’t load' && retried) ? answered : forced;
  return {
    place,
    target,
    bar,
    filters,
    period,
    /** The range in a sentence: "in the last 7 days". */
    range: rangeWords(filters.range),
    /** The period's operations and clients before any filter, and the target's whole traffic. */
    offered,
    stats,
    before,
    state,
    retry: () => setRetried(true),
  };
}

const docsLink = { href: '#', children: insightsHead.docs };

type HeadProps = {
  state: InsightsState;
  title: string;
  lede: string;
  /** The headline when nothing matched the filters. */
  nothing: string;
  couldntLoad: { title: string; lede: string };
};

/** The head of an Insights page whose headline is made from its data. */
export function InsightsHead({
  state,
  title,
  lede,
  nothing,
  couldntLoad,
}: HeadProps): ReactElement {
  return state === 'couldn’t load' ? (
    <PageHead titleKind="name" title={couldntLoad.title} lede={couldntLoad.lede} />
  ) : (
    <PageHead
      title={state === 'nothing matches' ? nothing : title}
      lede={lede}
      docsLink={docsLink}
      loading={state === 'loading'}
    />
  );
}
