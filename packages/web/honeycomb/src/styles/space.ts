import { vars } from '@graphql-hive/design-tokens';
import { layersStyles } from '@graphql-hive/honeycomb-primitives/styles/layers.css';
import type { StyleRule } from '@vanilla-extract/css';

/** A step of the spacing scale: 1 is 4px, 1.5 is 6px, 12 is 48px. */
export type Space = keyof typeof vars.space;

/** One recipe variant per spacing step, setting `gap`. */
export function gapVariants<Step extends Space = Space>(
  steps: readonly Step[] = Object.keys(vars.space).map(Number) as Step[],
): Record<Step, StyleRule> {
  const variants = {} as Record<Step, StyleRule>;
  for (const step of steps) {
    variants[step] = { '@layer': { [layersStyles.components]: { gap: vars.space[step] } } };
  }
  return variants;
}
