// Base UI draws Checkbox, Toggle and Radio over a hidden input, which cannot take the focus.
const usable = ':not([disabled], [type="hidden"], [aria-hidden="true"], [tabindex="-1"])';

/** The first control inside `root` that can take the focus, among the given selectors. */
export const firstControl = (
  root: ParentNode | null | undefined,
  selectors: readonly string[],
): HTMLElement | null =>
  root?.querySelector<HTMLElement>(selectors.map(selector => selector + usable).join(', ')) ?? null;
