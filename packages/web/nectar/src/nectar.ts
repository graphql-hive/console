import {
  executeSync,
  getOperationAST,
  GraphQLError,
  parse,
  print,
  validate,
  type DocumentNode,
  type ExecutionResult,
} from 'graphql';
import type { TypedDocumentNode } from '@graphql-typed-document-node/core';
import type { Context } from './answer/context';
import { delay, type Network } from './answer/network';
import { answerByDefault } from './answer/placeholder';
import { readChanges, writeChanges, type Change, type Store } from './answer/store';
import { inFlight, type Feature } from './features';
import { apiSchema } from './schema/schema';
import { hash, restartRuns } from './world/ids';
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
  /**
   * Where the mutations the visitor made are kept, to be made again on the next visit. Nothing is
   * kept when left out. Changes are for the world they were made in: when the world is another one,
   * or the last change is a week old, they are dropped.
   */
  store?: Store;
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
  /** Forgets everything the visitor changed, here and in the store. Tells whoever subscribed. */
  reset(): void;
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

const texts = new WeakMap<DocumentNode, string>();

function textOf(document: string | DocumentNode): string {
  if (typeof document === 'string') {
    return document;
  }
  let text = texts.get(document);
  if (text === undefined) {
    text = print(document);
    texts.set(document, text);
  }
  return text;
}

const refuse = <Data>(message: string): Answer<Data> => ({ errors: [new GraphQLError(message)] });

export function createNectar(options: NectarOptions = {}): Nectar {
  const schema = apiSchema();
  const now = startOfMinute(options.now ?? new Date());
  const input = options.world ?? demoWorld;
  const { store } = options;
  // What the world is made of, so changes kept for another world are not made in this one.
  const base = store ? hash(JSON.stringify(input)).toString(36) : '';
  let changes: Change[] = [];
  const context: Context = {
    world: createWorld(input),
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

  const tell = () => {
    for (const listener of listeners) {
      listener();
    }
  };

  function mutate<Data>(document: string | DocumentNode, variables?: unknown): Answer<Data> {
    const result = answer<Data>('mutation', document, variables);
    if (store && !result.errors) {
      changes.push({ as: context.world.viewer.key, document: textOf(document), variables });
      writeChanges(store, base, now, changes);
    }
    tell();
    return result;
  }

  // Changes are made again in the order they were made, each as the person who made it. One that
  // no longer fits the world (its target is gone, its permission was taken away) is passed over.
  if (store) {
    restartRuns();
    changes = readChanges(store, base, now);
    const viewer = context.world.viewer.key;
    for (const change of changes) {
      try {
        context.world.viewAs(change.as);
        answer('mutation', change.document, change.variables);
      } catch {
        // Passed over.
      }
    }
    context.world.viewAs(viewer);
    context.placeholders.clear();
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
      tell();
    },
    reset() {
      const viewer = context.world.viewer.key;
      changes = [];
      store?.write(null);
      restartRuns();
      context.world = createWorld(input);
      context.world.viewAs(viewer);
      tell();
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
