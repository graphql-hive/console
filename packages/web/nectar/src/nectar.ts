import {
  executeSync,
  getOperationAST,
  GraphQLError,
  parse,
  validate,
  type DocumentNode,
  type ExecutionResult,
} from 'graphql';
import type { TypedDocumentNode } from '@graphql-typed-document-node/core';
import type { Context } from './answer/context';
import { delay, type Network } from './answer/network';
import { answerByDefault } from './answer/placeholder';
import { inFlight, type Feature } from './features';
import { apiSchema } from './schema/schema';
import { demoWorld } from './world/index';
import { slugOf } from './world/slugs';
import { startOfMinute } from './world/time';
import { createWorld, type WorldInput } from './world/world';

export type NectarOptions = {
  /** The moment every date is counted back from. The real clock unless a spec or a screenshot fixes it. */
  now?: Date;
  /** The organizations and people to answer from. The demo world unless a spec brings its own. */
  world?: WorldInput;
  /**
   * Which features the API does not have yet are answered. Every one unless a list is given; the
   * public demo gives an empty list, so it shows only what the product does.
   */
  features?: readonly Feature[];
  /** The person to answer as, by the key the world gives them. The world's own viewer when left out. */
  viewer?: string;
  /** How long `request` takes. `instant` unless a preview wants to show loading. */
  network?: Network;
  /** The dice for `realistic` and `slow` waits. `Math.random` unless a spec loads them. */
  random?: () => number;
};

export type Variables = Record<string, unknown>;
export type Answer<Data = Record<string, unknown>> = ExecutionResult<Data>;
/** An operation as text, as a parsed document, or as a typed document, which types the answer too. */
export type Operation<Data, Vars> = string | TypedDocumentNode<Data, Vars>;

type Ask = <Data = Record<string, unknown>, Vars = Variables>(
  document: Operation<Data, Vars>,
  variables?: Vars,
) => Answer<Data>;

export type Nectar = {
  /** Answers a query, straight away. */
  query: Ask;
  /** Answers a mutation, then tells whoever subscribed that answers may have changed. */
  mutate: Ask;
  /**
   * Answers a query or a mutation the way a server would: later, after the wait the `network`
   * option sets. The answer is made when the wait is over. `offline` rejects; `stalled` never settles.
   * A preview with a network control passes its own `network` for the one request.
   */
  request<Data = Record<string, unknown>, Vars = Variables>(
    document: Operation<Data, Vars>,
    variables?: Vars,
    options?: { network?: Network },
  ): Promise<Answer<Data>>;
  /** Calls back after each mutation. Returns the way to stop. */
  subscribe(listener: () => void): () => void;
  /** The fields answered with a placeholder so far, as `Type.field`, sorted. */
  placeholders(): string[];
  /** The key of the person every answer is for. */
  viewer(): string;
  /**
   * Answers as another person from here on, as if they had signed in: `me`, the organizations
   * listed and what each `viewerCan` field says all follow. Tells whoever subscribed.
   */
  viewAs(person: string): void;
  /** The members an organization names as worth viewing it as, one for each case. */
  viewers(organizationSlug: string): Array<{ person: string; name: string; shows: string }>;
  /** The moment every date in an answer is counted back from. */
  now: Date;
};

const parsed = new Map<string, DocumentNode>();
const checked = new WeakMap<DocumentNode, readonly GraphQLError[]>();

function read(document: string | DocumentNode): DocumentNode {
  if (typeof document !== 'string') {
    return document;
  }
  let node = parsed.get(document);
  if (!node) {
    node = parse(document);
    parsed.set(document, node);
  }
  return node;
}

const refuse = <Data>(message: string): Answer<Data> => ({ errors: [new GraphQLError(message)] });

export function createNectar(options: NectarOptions = {}): Nectar {
  const schema = apiSchema();
  const now = startOfMinute(options.now ?? new Date());
  const context: Context = {
    world: createWorld(options.world ?? demoWorld),
    now,
    features: new Set(options.features ?? inFlight),
    placeholders: new Set(),
  };
  if (options.viewer !== undefined) {
    context.world.viewAs(options.viewer);
  }
  const listeners = new Set<() => void>();
  const network = options.network ?? 'instant';
  const random = options.random ?? Math.random;

  function answer<Data>(
    kind: 'query' | 'mutation',
    source: string | DocumentNode,
    variables?: unknown,
  ): Answer<Data> {
    let document: DocumentNode;
    try {
      document = read(source);
    } catch (error) {
      return { errors: [error as GraphQLError] };
    }
    let errors = checked.get(document);
    if (!errors) {
      errors = validate(schema, document);
      checked.set(document, errors);
    }
    if (errors.length > 0) {
      return { errors };
    }
    const operation = getOperationAST(document);
    if (operation?.operation !== kind) {
      return refuse(
        `Nectar was asked to run a ${operation?.operation ?? 'document with several operations'} as a ${kind}.`,
      );
    }
    return executeSync({
      schema,
      document,
      variableValues: variables as Variables | undefined,
      contextValue: context,
      fieldResolver: answerByDefault,
    }) as Answer<Data>;
  }

  function mutate<Data>(document: string | DocumentNode, variables?: unknown): Answer<Data> {
    const result = answer<Data>('mutation', document, variables);
    for (const listener of listeners) {
      listener();
    }
    return result;
  }

  return {
    query: (document, variables) => answer('query', document, variables),
    mutate,
    request<Data>(
      source: string | DocumentNode,
      variables?: unknown,
      options?: { network?: Network },
    ) {
      return new Promise<Answer<Data>>((resolve, reject) => {
        let document: DocumentNode;
        try {
          document = read(source);
        } catch (error) {
          resolve({ errors: [error as GraphQLError] });
          return;
        }
        const sentOn = options?.network ?? network;
        const wait = delay(sentOn, document, random);
        if (wait === Infinity) {
          return;
        }
        setTimeout(() => {
          if (sentOn === 'offline') {
            reject(new TypeError('Failed to fetch'));
          } else if (getOperationAST(document)?.operation === 'mutation') {
            resolve(mutate<Data>(document, variables));
          } else {
            resolve(answer<Data>('query', document, variables));
          }
        }, wait);
      });
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    placeholders: () => [...context.placeholders].sort(),
    viewer: () => context.world.viewer.key,
    viewAs(person) {
      context.world.viewAs(person);
      for (const listener of listeners) {
        listener();
      }
    },
    viewers: organizationSlug =>
      (
        context.world.everyOrganization.find(one => slugOf(one) === organizationSlug)?.data
          .viewAs ?? []
      ).flatMap(one => {
        const person = context.world.person(one.person);
        return person ? [{ person: person.key, name: person.displayName, shows: one.shows }] : [];
      }),
    now,
  };
}
