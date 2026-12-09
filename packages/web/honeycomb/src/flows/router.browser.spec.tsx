import { expect, test } from 'vitest';
import { render } from '../testing/render';
import { Routed } from './router.preview';

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const collapsedKey = 'honeycomb-foundry:sidebar-collapsed';

test(
  'the shell stays mounted while routes load, fail and change',
  { timeout: 20_000 },
  async () => {
    localStorage.removeItem(collapsedKey);
    const host = render(<Routed load="fails" startAt="/notifications/email-deliveries" />);
    // While a route is pending React keeps the page before it in the document, hidden.
    const layout = () =>
      [...host.querySelectorAll('[data-hc-page]')]
        .find(page => !page.getAttribute('style')?.includes('display: none'))
        ?.getAttribute('data-hc-page');
    const busy = () => host.querySelectorAll('[aria-busy="true"]').length;
    const click = (selector: string, text?: string) =>
      [...host.querySelectorAll<HTMLElement>(selector)]
        .find(element => !text || element.textContent?.trim() === text)
        ?.click();
    await wait(100);
    const sidebar = host.querySelector('nav');
    const header = host.querySelector('header');

    // Pending: the page layout is already there, with its blocks loading.
    expect(layout()).toBe('wide');
    expect(busy()).toBeGreaterThan(0);

    // Failed: still the page layout.
    await expect.poll(busy, { timeout: 3000 }).toBe(0);
    expect(layout()).toBe('wide');

    click('nav a', 'Activity');
    await expect.poll(layout, { timeout: 1000 }).toBe('article');
    await expect.poll(busy, { timeout: 3000 }).toBe(0);

    // Back to a wide page with the Sidebar collapsed: the hidden article page mustn't keep its room.
    click('[aria-label="Collapse sidebar"]');
    await wait(500);
    click('[aria-label="Back"]');
    await expect.poll(layout, { timeout: 1000 }).toBe('wide');
    expect(host.querySelectorAll('[data-hc-page]').length).toBe(2);
    expect(sidebar?.parentElement?.getBoundingClientRect().width).toBeLessThan(100);

    expect(host.querySelector('nav')).toBe(sidebar);
    expect(host.querySelector('header')).toBe(header);
    localStorage.removeItem(collapsedKey);
  },
);
