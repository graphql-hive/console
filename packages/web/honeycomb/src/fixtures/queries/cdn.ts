import { graphql } from '../__generated__';
import type { TargetCdnQuery } from '../__generated__/graphql';
import { defaultGraph } from '../cdn';
import type { SchemaProject } from '../schema';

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

export type CdnPlace = {
  /** Nectar has no such target. */
  absent: boolean;
  project: SchemaProject;
  /** Nothing composed yet, so the CDN has no file to serve. */
  nothingYet: boolean;
  /** The id of the version the CDN serves. */
  version?: string;
  contracts: string[];
  /** The address of a graph: the default one, or a contract by its name. */
  urlOf: (graph: string) => string;
};

export function toCdnPlace(data: TargetCdnQuery | undefined): CdnPlace {
  const project = data?.organizationBySlug?.projectBySlug;
  const target = project?.targetBySlug;
  const contracts = (target?.contracts.edges ?? []).map(({ node }) => node);
  return {
    absent: !target,
    project: projects[project?.type ?? ''] ?? 'federation',
    nothingYet: target ? !target.latestValidSchemaVersion : false,
    version: target?.latestValidSchemaVersion?.id,
    contracts: contracts.map(contract => contract.contractName),
    urlOf: graph =>
      (graph === defaultGraph
        ? undefined
        : contracts.find(contract => contract.contractName === graph)?.cdnUrl) ??
      target?.cdnUrl ??
      '',
  };
}
