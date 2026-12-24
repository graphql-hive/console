import { vi } from 'vitest';

// jsdom has no working matchMedia. Files needing a specific response stub their own.
vi.stubGlobal('matchMedia', (query: string) => ({
  matches: false,
  media: query,
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
}));

// jsdom has no layout, so Range lacks the rect methods CodeMirror measures
// with when it scrolls a position into view.
const emptyRect = () => new DOMRect();
Range.prototype.getBoundingClientRect = emptyRect;
Range.prototype.getClientRects = () => Object.assign([], { item: () => null });
