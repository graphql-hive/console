import type { World } from '../world/world';

export type Context = {
  world: World;
  /** The moment every "ago" is counted from, fixed for the session. */
  now: Date;
  /** Fields answered with a placeholder so far, as `Type.field`. */
  placeholders: Set<string>;
};
