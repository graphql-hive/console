import type { Feature } from '../features';
import type { World } from '../world/world';

export type Context = {
  world: World;
  /** The moment every "ago" is counted from, fixed for the session. */
  now: Date;
  /** The in-flight features that are on. A field of one that is off is refused. */
  features: ReadonlySet<Feature>;
  /** Fields answered with a placeholder so far, as `Type.field`. */
  placeholders: Set<string>;
};
