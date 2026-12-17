import type { Resolvers } from '../__generated__/types';
import { allowed, can } from '../answer/can';
import { connection } from '../answer/connection';
import { targetBy } from '../answer/find';
import { historyOf } from '../world/history';
import {
  addCdnToken,
  cdnKeyOf,
  cdnTokensOf,
  cdnUrlOf,
  collectionNode,
  collectionsOf,
  operationNode,
  preflightOf,
  setPreflight,
  type CollectionNode,
} from '../world/lab';
import { ago } from '../world/time';
import type { TargetNode, World } from '../world/world';

type Selector = { organizationSlug: string; projectSlug: string; targetSlug: string };

/** The target a Lab mutation is for, once the viewer is known to be allowed. */
function targetFor(world: World, selector: Selector, permission: Parameters<typeof allowed>[2]) {
  const target = targetBy(world, { bySelector: selector });
  if (!target) {
    throw new Error(`Missing permission for performing '${permission}' on resource`);
  }
  allowed(world, target.project.organization, permission);
  return target;
}

const refused = (message: string) => ({ ok: null, error: { message } });

const maxInput = 10_000;

// The API's rules and wording for a saved operation. A text left out is not looked at.
const json = (label: string, text: string | null | undefined) => {
  if (!text) {
    return null;
  }
  if (text.length > maxInput) {
    return `${label} must be at most ${maxInput} characters long`;
  }
  try {
    JSON.parse(text);
    return null;
  } catch {
    return `${label} must be valid JSON, e.g. {"key": "value"}`;
  }
};

const named = (name: string | null | undefined) =>
  name == null
    ? null
    : name.length < 1
      ? 'Name is required'
      : name.length > 100
        ? 'Name must be at most 100 characters long'
        : null;

const queried = (query: string | null | undefined) =>
  query == null
    ? null
    : query.length < 1
      ? 'Query is required'
      : query.length > maxInput
        ? `Query must be at most ${maxInput} characters long`
        : null;

const collectionIn = (target: TargetNode, id: string): CollectionNode | undefined =>
  collectionsOf(target).find(collection => collection.id === id);

const operationIn = (target: TargetNode, id: string) =>
  collectionsOf(target)
    .flatMap(collection => collection.operations)
    .find(operation => operation.id === id);

const lab = (world: World, target: TargetNode, permission: Parameters<typeof can>[2]) =>
  can(world, target.project.organization, permission);

export const labResolvers: Resolvers = {
  Query: {
    isCDNEnabled: () => true,
    lab: (_, { selector }, { world }) => {
      const target = targetFor(world, selector, 'laboratory:describe');
      const schema = historyOf(target).versions.find(version => version.composed.sdl)?.composed.sdl;
      return schema ? { schema, mocks: {} } : null;
    },
  },
  Target: {
    viewerCanViewLaboratory: (target, _args, { world }) =>
      lab(world, target, 'laboratory:describe'),
    viewerCanModifyLaboratory: (target, _args, { world }) =>
      lab(world, target, 'laboratory:modify'),
    viewerCanModifyPreflightScript: (target, _args, { world }) =>
      lab(world, target, 'laboratory:modifyPreflightScript'),
    viewerCanViewSchemaProposals: () => true,
    viewerCanModifyCDNAccessToken: (target, _args, { world }) =>
      lab(world, target, 'cdnAccessToken:modify'),
    documentCollections: (target, page, { world }) => {
      allowed(world, target.project.organization, 'laboratory:describe');
      return connection(collectionsOf(target), page);
    },
    documentCollection: (target, { id }, { world }) => {
      allowed(world, target.project.organization, 'laboratory:describe');
      return collectionIn(target, id) ?? null;
    },
    documentCollectionOperation: (target, { id }, { world }) => {
      allowed(world, target.project.organization, 'laboratory:describe');
      return operationIn(target, id) ?? null;
    },
    preflightScript: target => preflightOf(target),
    cdnUrl: cdnUrlOf,
    cdnAccessTokens: (target, page, { world }) => {
      allowed(world, target.project.organization, 'cdnAccessToken:modify');
      return connection(cdnTokensOf(target), page);
    },
  },
  Contract: {
    cdnUrl: contract => `${cdnUrlOf(contract.target)}/contracts/${contract.contractName}`,
  },
  DocumentCollection: {
    createdAt: (collection, _args, { now }) => ago(now, collection.created),
    updatedAt: (collection, _args, { now }) => ago(now, collection.updated),
    operations: (collection, page) => connection(collection.operations, page),
  },
  DocumentCollectionOperation: {
    createdAt: (operation, _args, { now }) => ago(now, operation.created),
    updatedAt: (operation, _args, { now }) => ago(now, operation.updated),
  },
  PreflightScript: {
    createdAt: (script, _args, { now }) => ago(now, script.created),
    updatedAt: (script, _args, { now }) => ago(now, script.updated),
  },
  CdnAccessToken: {
    alias: token => token.data.alias,
    createdAt: (token, _args, { now }) => ago(now, token.data.created),
    firstCharacters: token => cdnKeyOf(token).slice(0, 5),
    lastCharacters: token => cdnKeyOf(token).slice(-5),
  },
  Mutation: {
    createDocumentCollection: (_, { selector, input }, { world }) => {
      const target = targetFor(world, selector, 'laboratory:modify');
      const collection = collectionNode(target, {
        name: input.name,
        description: input.description ?? undefined,
        created: {},
        operations: [],
      });
      collectionsOf(target).push(collection);
      return { ok: { collection, updatedTarget: target }, error: null };
    },
    updateDocumentCollection: (_, { selector, input }, { world }) => {
      const target = targetFor(world, selector, 'laboratory:modify');
      const collection = collectionIn(target, input.collectionId);
      if (!collection) {
        return refused('Failed to locate a document collection');
      }
      collection.name = input.name;
      collection.description = input.description ?? null;
      collection.updated = {};
      return { ok: { collection, updatedTarget: target }, error: null };
    },
    deleteDocumentCollection: (_, { selector, id }, { world }) => {
      const target = targetFor(world, selector, 'laboratory:modify');
      const collections = collectionsOf(target);
      const collection = collectionIn(target, id);
      if (collection) {
        collections.splice(collections.indexOf(collection), 1);
      }
      return { ok: { deletedId: id, updatedTarget: target }, error: null };
    },
    createOperationInDocumentCollection: (_, { selector, input }, { world }) => {
      const target = targetFor(world, selector, 'laboratory:modify');
      const collection = collectionIn(target, input.collectionId);
      if (!collection) {
        return refused('Collection not found.');
      }
      const problem =
        named(input.name) ??
        queried(input.query) ??
        json('Variables', input.variables) ??
        json('Headers', input.headers);
      if (problem) {
        return refused(problem);
      }
      const operation = operationNode(
        collection,
        {
          name: input.name,
          query: input.query,
          variables: input.variables ?? undefined,
          headers: input.headers ?? undefined,
        },
        {},
      );
      collection.operations.push(operation);
      return { ok: { operation, collection, updatedTarget: target }, error: null };
    },
    updateOperationInDocumentCollection: (_, { selector, input }, { world }) => {
      const target = targetFor(world, selector, 'laboratory:modify');
      const collection = collectionIn(target, input.collectionId);
      const operation = collection?.operations.find(one => one.id === input.operationId);
      if (!collection || !operation) {
        return refused('Collection document not found. 1');
      }
      const problem =
        named(input.name) ??
        queried(input.query) ??
        json('Variables', input.variables) ??
        json('Headers', input.headers);
      if (problem) {
        return refused(problem);
      }
      operation.name = input.name ?? operation.name;
      operation.query = input.query ?? operation.query;
      operation.variables = input.variables ?? operation.variables;
      operation.headers = input.headers ?? operation.headers;
      operation.updated = {};
      return { ok: { operation, collection, updatedTarget: target }, error: null };
    },
    deleteOperationInDocumentCollection: (_, { selector, id }, { world }) => {
      const target = targetFor(world, selector, 'laboratory:modify');
      const operation = operationIn(target, id);
      if (!operation) {
        return refused('Collection document not found.');
      }
      const collection = operation.collection;
      collection.operations.splice(collection.operations.indexOf(operation), 1);
      return {
        ok: { deletedId: id, updatedCollection: collection, updatedTarget: target },
        error: null,
      };
    },
    updatePreflightScript: (_, { input }, { world }) => {
      const target = targetFor(world, input.selector, 'laboratory:modifyPreflightScript');
      if (input.sourceCode.length > 5_000) {
        return refused('Source code must be less than 5000 characters');
      }
      return {
        ok: { preflightScript: setPreflight(target, input.sourceCode), updatedTarget: target },
        error: null,
      };
    },
    createCdnAccessToken: (_, { input }, { world }) => {
      const target = targetBy(world, input.target);
      if (!target) {
        throw new Error("Missing permission for performing 'cdnAccessToken:modify' on resource");
      }
      if (input.alias.length < 3) {
        return refused('Must be at least 3 characters long');
      }
      if (input.alias.length > 100) {
        return refused('Can not be longer than 100 characters');
      }
      allowed(world, target.project.organization, 'cdnAccessToken:modify');
      const token = addCdnToken(target, input.alias);
      return {
        ok: {
          createdCdnAccessToken: token,
          secretAccessToken: cdnKeyOf(token),
          cdnUrl: cdnUrlOf(target),
        },
        error: null,
      };
    },
    deleteCdnAccessToken: (_, { input }, { world }) => {
      const target = targetBy(world, input.target);
      if (!target) {
        throw new Error("Missing permission for performing 'cdnAccessToken:modify' on resource");
      }
      allowed(world, target.project.organization, 'cdnAccessToken:modify');
      const tokens = cdnTokensOf(target);
      const token = tokens.find(one => one.id === input.cdnAccessTokenId);
      if (!token) {
        return refused('The CDN Access Token does not exist.');
      }
      tokens.splice(tokens.indexOf(token), 1);
      return { ok: { deletedCdnAccessTokenId: token.id }, error: null };
    },
  },
};
