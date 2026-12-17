import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactElement,
} from 'react';
import { browserStore, createNectar, type Network, type Operation } from '@graphql-hive/nectar';

// `?now=2026-11-17T09:30:00Z` fixes the clock, for a screenshot that has to look the same tomorrow.
const fixedNow = () => {
  const asked = new URLSearchParams(globalThis.location?.search).get('now');
  const moment = asked ? new Date(asked) : undefined;
  return moment && !Number.isNaN(moment.getTime()) ? moment : undefined;
};

/**
 * The one nectar every preview on the page asks, so what one changes the others see. What is
 * changed is kept in the browser, so it is still there after a reload, until Reset.
 */
export const nectar = createNectar({
  now: fixedNow(),
  store: browserStore('honeycomb-foundry:nectar'),
});

let changes = 0;
nectar.subscribe(() => {
  changes++;
});
const changeCount = () => changes;

/** Counts the mutations so far, so a hook that depends on it asks again after each one. */
const useChanges = () => useSyncExternalStore(nectar.subscribe, changeCount);

const keyOf = (variables: unknown) => JSON.stringify(variables ?? null);

/**
 * An answer straight away, kept up to date after every mutation. For what is on every screen and
 * should never be seen loading in a preview, such as the shell.
 */
export function useAnswer<Data, Vars>(
  document: Operation<Data, Vars>,
  variables?: Vars,
): Data | undefined {
  const seen = useChanges();
  const key = keyOf(variables);
  return useMemo(() => nectar.query(document, variables).data ?? undefined, [document, key, seen]);
}

export type Asked<Data> = {
  status: 'loading' | 'failed' | 'ready';
  data?: Data;
  /** Asks again after a failure. */
  retry: () => void;
};

/**
 * An answer the way a page gets one from a server: loading first, then there or failed. `network`
 * is the preview's control. After a mutation it asks again and keeps showing what it had.
 */
export function useAsked<Data, Vars>(
  document: Operation<Data, Vars>,
  variables: Vars,
  network: Network = 'instant',
): Asked<Data> {
  const seen = useChanges();
  const key = keyOf(variables);
  const [attempt, setAttempt] = useState(0);
  const [held, setHeld] = useState<{ for: string; status: Asked<Data>['status']; data?: Data }>({
    for: '',
    status: 'loading',
  });
  const asking = `${key} ${network} ${attempt}`;

  useEffect(() => {
    let current = true;
    nectar.request(document, variables, { network }).then(
      answer => {
        if (current) {
          setHeld(
            answer.data && !answer.errors
              ? { for: asking, status: 'ready', data: answer.data }
              : { for: asking, status: 'failed' },
          );
        }
      },
      () => {
        if (current) {
          setHeld({ for: asking, status: 'failed' });
        }
      },
    );
    return () => {
      current = false;
    };
  }, [document, asking, seen]);

  const retry = () => setAttempt(count => count + 1);
  // A new question starts from loading; the same one asked again keeps its last answer on screen.
  return held.for === asking
    ? { status: held.status, data: held.data, retry }
    : { status: 'loading', retry };
}

type Refusal = { error?: { message?: string | null } | null } | null;

/**
 * Sends a mutation to the one nectar. Gives back why it was refused, and nothing when it went
 * through.
 */
export function send<Data, Vars>(document: Operation<Data, Vars>, variables: Vars) {
  const answer = nectar.mutate(document, variables);
  const failed = answer.errors?.[0]?.message;
  const refused = Object.values(answer.data ?? {})
    .map(result => (result as Refusal)?.error?.message)
    .find(message => message != null);
  return failed ?? refused ?? undefined;
}

const owner = nectar.viewer();
const acme = nectar.viewers('acme');
// Northwind's members show what acme has none of: single sign-on, SCIM and groups.
const northwind = nectar
  .viewers('northwind')
  .filter(viewer => !acme.some(other => other.person === viewer.person))
  .map(viewer => ({ ...viewer, shows: `${viewer.shows}, in northwind` }));
const named = [...acme, ...northwind];
const optionOf = (viewer: (typeof named)[number]) => `${viewer.name} · ${viewer.shows}`;

/**
 * The secondary controls of a screen on nectar: who to view the organization as, one named member
 * per case worth seeing, and a switch that forgets everything changed so far when it is flipped.
 * Someone from northwind opens the screen there, since they are not in acme.
 */
export const sessionControls = {
  viewAs: {
    type: 'select',
    options: named.map(optionOf),
    default: optionOf(named.find(viewer => viewer.person === owner) ?? named[0]!),
  },
  reset: { type: 'boolean', default: false },
} as const;

export type SessionValues = { viewAs?: string; reset?: boolean };

/** Applies the session controls to the one nectar. */
export function useSession({ viewAs, reset = false }: SessionValues): void {
  const before = useRef(reset);
  useEffect(() => {
    const person = named.find(viewer => optionOf(viewer) === viewAs)?.person ?? owner;
    if (nectar.viewer() !== person) {
      nectar.viewAs(person);
    }
  }, [viewAs]);
  useEffect(() => {
    if (before.current !== reset) {
      before.current = reset;
      nectar.reset();
    }
  }, [reset]);
}

/** A screen under its preview's session controls. A screen in a router leaves them to the router. */
export function Session({
  children,
  ...session
}: SessionValues & { children: ReactElement }): ReactElement {
  useSession(session);
  return children;
}
