// @types/mjml-core lacks assignComponents, which registers mjml-preset-core's components.
export {};

declare module 'mjml-core' {
  export function assignComponents(target: typeof components, source: unknown[]): void;
}
