import { useState, type ReactElement } from 'react';
import type { BlockVariant } from '../../../components/blocks/block/block';
import type { DataBlockState } from '../../../components/blocks/block/data-block';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { insightsHead } from '../../../fixtures/insights';
import type { FixtureLink } from '../../fixture-shell';
import {
  InsightsBar,
  noInsightsFilters,
  type InsightsBarProps,
  type InsightsFilters,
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
  Pick<InsightsBarProps, 'operationFilter' | 'clientFilter'> & {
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
