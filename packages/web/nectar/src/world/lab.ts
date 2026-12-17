import { hash, idOf, nextOf } from './ids';
import type { CdnToken, Collection, Duration } from './types';
import type { TargetNode } from './world';

export type CollectionOperationNode = {
  id: string;
  collection: CollectionNode;
  name: string;
  query: string;
  variables: string | null;
  headers: string | null;
  created: Duration;
  updated: Duration;
};

export type CollectionNode = {
  id: string;
  target: TargetNode;
  name: string;
  description: string | null;
  created: Duration;
  updated: Duration;
  operations: CollectionOperationNode[];
};

const collections = new WeakMap<TargetNode, CollectionNode[]>();

export const operationNode = (
  collection: CollectionNode,
  data: Collection['operations'][number],
  created: Duration,
  key = String(nextOf('lab-made')),
): CollectionOperationNode => ({
  id: idOf('collection-operation', collection.id, data.name, key),
  collection,
  name: data.name,
  query: data.query,
  variables: data.variables ?? null,
  headers: data.headers ?? null,
  created,
  updated: created,
});

export function collectionNode(
  target: TargetNode,
  data: Collection,
  key = String(nextOf('lab-made')),
): CollectionNode {
  const collection: CollectionNode = {
    id: idOf('collection', target.id, data.name, key),
    target,
    name: data.name,
    description: data.description ?? null,
    created: data.created,
    updated: data.updated ?? data.created,
    operations: [],
  };
  collection.operations = data.operations.map((operation, index) =>
    operationNode(collection, operation, data.created, `written ${index}`),
  );
  return collection;
}

/** The Lab's saved operations for a target, as a list a mutation can change. */
export function collectionsOf(target: TargetNode): CollectionNode[] {
  let nodes = collections.get(target);
  if (!nodes) {
    nodes = (target.data.collections ?? []).map(data => collectionNode(target, data, 'written'));
    collections.set(target, nodes);
  }
  return nodes;
}

export type PreflightNode = {
  id: string;
  sourceCode: string;
  created: Duration;
  updated: Duration;
};

const scripts = new WeakMap<TargetNode, PreflightNode | null>();

export function preflightOf(target: TargetNode): PreflightNode | null {
  let script = scripts.get(target);
  if (script === undefined) {
    const written = target.data.preflight;
    script = written
      ? {
          id: idOf('preflight', target.id),
          sourceCode: written.source,
          created: written.created,
          updated: written.updated ?? written.created,
        }
      : null;
    scripts.set(target, script);
  }
  return script;
}

export function setPreflight(target: TargetNode, sourceCode: string): PreflightNode {
  const before = preflightOf(target);
  const script: PreflightNode = {
    id: before?.id ?? idOf('preflight', target.id),
    sourceCode,
    created: before?.created ?? {},
    updated: {},
  };
  scripts.set(target, script);
  return script;
}

export type CdnTokenNode = { id: string; target: TargetNode; data: CdnToken };

const cdnTokens = new WeakMap<TargetNode, CdnTokenNode[]>();

/** The key a CDN token is used by, in the API's format. Only shown when the token is made. */
export function cdnKeyOf(token: CdnTokenNode): string {
  const secret = [1, 2, 3, 4, 5].map(seed => hash(token.id, seed).toString(16)).join('');
  return `hv2${btoa(`${token.id}:${secret}`)}`;
}

/** A target's CDN access tokens, newest first. */
export function cdnTokensOf(target: TargetNode): CdnTokenNode[] {
  let tokens = cdnTokens.get(target);
  if (!tokens) {
    tokens = (target.data.cdnTokens ?? []).map(data => ({
      id: idOf('cdn-token', target.id, data.alias),
      target,
      data,
    }));
    cdnTokens.set(target, tokens);
  }
  return tokens;
}

export function addCdnToken(target: TargetNode, alias: string): CdnTokenNode {
  const token: CdnTokenNode = {
    id: idOf('cdn-token', target.id, alias, String(nextOf('lab-issued'))),
    target,
    data: { alias, created: {} },
  };
  cdnTokensOf(target).unshift(token);
  return token;
}

/** Where a target's schema is read from. Nothing answers there. */
export const cdnUrlOf = (target: TargetNode) => `https://cdn.example.com/artifacts/v1/${target.id}`;

/** A target's contract as it is answered, which says which target it is. */
export type ContractNode = {
  id: string;
  contractName: string;
  createdAt: string;
  includeTags: string[] | null;
  excludeTags: string[] | null;
  removeUnreachableTypesFromPublicApiSchema: boolean;
  target: TargetNode;
};
