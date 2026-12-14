// mjml-preset-core and mjml-validator ship no types.
// Only what components.ts uses is declared.

declare module 'mjml-preset-core' {
  const presetCore: {
    components: unknown[];
    dependencies: Record<string, unknown>;
  };
  export default presetCore;
}

declare module 'mjml-validator' {
  export const dependencies: Record<string, unknown>;
  export function assignDependencies(
    target: Record<string, unknown>,
    ...sources: Record<string, unknown>[]
  ): Record<string, unknown>;
}
