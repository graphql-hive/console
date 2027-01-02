import { afterEach, describe, expect, it } from 'vitest';
import { commands } from 'vitest/browser';

// The command lives in vitest.browser.config.ts.
declare module 'vitest/browser' {
  interface BrowserCommands {
    standalonePage: () => Promise<string>;
  }
}

type PageWindow = Window & { errors: string[] };

// First in the page, so it hears an error from the bundle as it loads.
const listen = `<script>
  window.errors = [];
  addEventListener('error', event => errors.push(String(event.message)));
  addEventListener('unhandledrejection', event => errors.push(String(event.reason)));
</script>`;

const until = async <T>(read: () => T | null | undefined | false) => {
  const end = Date.now() + 10_000;
  for (;;) {
    const value = read();
    if (value) return value;
    if (Date.now() > end) throw new Error(`Still waiting for ${String(read)}`);
    await new Promise(resolve => setTimeout(resolve, 50));
  }
};

afterEach(() => document.body.replaceChildren());

describe('the standalone page', () => {
  // The only check of the built bundle: every other spec runs the source.
  it('loads as one classic script, with its icons and colors', async () => {
    const html = await commands.standalonePage();
    const frame = document.createElement('iframe');
    frame.style.cssText = 'width: 1200px; height: 700px; border: 0';
    frame.srcdoc = html.replace('<head>', `<head>${listen}`);
    document.body.append(frame);

    const page = await until(() => frame.contentDocument?.querySelector('[data-apiary]'));
    const view = frame.contentWindow as PageWindow;
    const { body } = page.ownerDocument;
    await until(() => page.querySelector('.cm-editor'));

    const use = await until(() => page.querySelector('button svg use'));
    const symbol = body.querySelector(use.getAttribute('href') ?? 'none');
    expect(symbol?.tagName).toBe('symbol');
    expect(use.getBoundingClientRect().width).toBeGreaterThan(0);

    // Transparent is what a body gets when the token behind its background did not resolve.
    expect(view.getComputedStyle(body).backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
    expect(view.getComputedStyle(page).fontFamily).toContain('Instrument Sans');

    expect(view.errors).toEqual([]);
  });
});
