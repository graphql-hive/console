import type { ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';

const mounted: { root: Root; host: HTMLElement }[] = [];

/** Mounts `ui` in the page for a browser spec. The setup file takes it away after each spec. */
export function render(ui: ReactNode): HTMLElement {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  flushSync(() => root.render(ui));
  mounted.push({ root, host });
  return host;
}

export function cleanup(): void {
  for (const { root, host } of mounted.splice(0)) {
    root.unmount();
    host.remove();
  }
}
