// jsdom has no layout, so it lacks what components ask of it when they scroll or measure.
Element.prototype.scrollIntoView = () => undefined;
Element.prototype.getAnimations = () => [];
globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
