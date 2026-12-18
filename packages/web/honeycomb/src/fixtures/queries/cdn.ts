import { graphql } from '../__generated__';
import type { TargetCdnQuery } from '../__generated__/graphql';
import { cdn, defaultGraph } from '../cdn';
import { timeWords } from '../labels';
import type { SchemaProject } from '../schema';
import { dayLabel, timeOf } from './format';

/** Where a target's graphs are on the CDN: its own address and one for each contract. */
export const TargetCdnDocument = graphql(`
  query TargetCdn($organizationSlug: String!, $projectSlug: String!, $targetSlug: String!) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      projectBySlug(projectSlug: $projectSlug) {
        id
        type
        targetBySlug(targetSlug: $targetSlug) {
          id
          cdnUrl
          latestValidSchemaVersion {
            id
            date
            meta {
              commit
            }
          }
          contracts(first: 50) {
            edges {
              node {
                id
                contractName
                cdnUrl
              }
            }
          }
        }
      }
    }
  }
`);

const projects: Record<string, SchemaProject> = {
  FEDERATION: 'federation',
  STITCHING: 'stitching',
  SINGLE: 'monolith',
};

type CdnPlace = {
  /** Nectar has no such target. */
  absent: boolean;
  project: SchemaProject;
  /** Nothing composed yet, so the CDN has no file to serve. */
  nothingYet: boolean;
  /** The version the CDN serves and since when, in the note's words. */
  serving?: string;
  contracts: string[];
  /** The address of a graph: the default one, or a contract by its name. */
  urlOf: (graph: string) => string;
};

export function toCdnPlace(data: TargetCdnQuery | undefined, now: Date): CdnPlace {
  const project = data?.organizationBySlug?.projectBySlug;
  const target = project?.targetBySlug;
  const contracts = (target?.contracts.edges ?? []).map(({ node }) => node);
  const live = target?.latestValidSchemaVersion;
  const day = live ? dayLabel(live.date, now) : '';
  return {
    absent: !target,
    project: projects[project?.type ?? ''] ?? 'federation',
    nothingYet: target ? !target.latestValidSchemaVersion : false,
    serving: live
      ? cdn.serving.since(
          (live.meta?.commit ?? live.id).slice(0, 7),
          day === timeWords.today || day === timeWords.yesterday ? day.toLowerCase() : day,
          timeOf(live.date),
        )
      : undefined,
    contracts: contracts.map(contract => contract.contractName),
    urlOf: graph =>
      (graph === defaultGraph
        ? undefined
        : contracts.find(contract => contract.contractName === graph)?.cdnUrl) ??
      target?.cdnUrl ??
      '',
  };
}
