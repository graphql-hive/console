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

/** The bar of an Insights page, holding the filters itself unless the host does. */
export function useInsightsBar({
  filters,
  onFiltersChange,
  links,
  operationFilter,
}: InsightsHostProps & Pick<InsightsBarProps, 'operationFilter'>): ReactElement {
  const [own, setOwn] = useState(noInsightsFilters);
  return (
    <InsightsBar
      filters={onFiltersChange ? (filters ?? noInsightsFilters) : own}
      onFiltersChange={onFiltersChange ?? setOwn}
      operationFilter={operationFilter}
      manageLink={links?.savedFilters}
    />
  );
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
