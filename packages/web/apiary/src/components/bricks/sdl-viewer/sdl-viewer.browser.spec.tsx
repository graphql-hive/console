import '@graphql-hive/design-tokens/tokens.css';
import { flushSync } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { SdlViewer } from './sdl-viewer';

const sdl = 'type Query {\n  user: User\n}\n\ntype User {\n  id: ID\n}\n';

const mounted: { root: Root; host: HTMLElement }[] = [];

afterEach(() => {
  for (const { root, host } of mounted.splice(0)) {
    root.unmount();
    host.remove();
  }
});

const mount = (onSelect = vi.fn()) => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  flushSync(() =>
    root.render(
      <SdlViewer
        sdl={sdl}
        height={300}
        annotations={new Map([['Query.user', { value: '12 requests' }]])}
        renderHover={coordinate =>
          coordinate === 'Query.user' ? <button type="button">More</button> : null
        }
        onSelect={onSelect}
      />,
    ),
  );
  mounted.push({ root, host });
  const text = host.querySelector<HTMLElement>('.cm-content');
  if (!text) throw new Error('no text');
  text.focus();
  return {
    host,
    text,
    onSelect,
    active: () => host.querySelector('.cm-line.cm-sdl-active')?.textContent,
    said: () => host.querySelector('.cm-announced')?.textContent,
  };
};

describe('SdlViewer by keyboard', () => {
  it('moves a highlighted line with the arrows and says each line with what its column shows', async () => {
    const { active, said } = mount();

    await userEvent.keyboard('{ArrowDown}');

    expect(active()).toBe('  user: User');
    await expect.poll(said).toBe('user: User. 12 requests. Has details, press Space');
  });

  it('selects the line with Enter, and goes to the definition of a name picked with Right', async () => {
    const { active, onSelect } = mount();

    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(onSelect).toHaveBeenLastCalledWith('Query.user');

    await userEvent.keyboard('{ArrowRight}{Enter}');
    expect(active()).toBe('type User {');
  });

  it('opens the card for the line with Space, and Escape closes it and returns to the text', async () => {
    const { host, text } = mount();
    const more = () => host.querySelector<HTMLElement>('.cm-sdl-card button');

    await userEvent.keyboard('{ArrowDown} ');
    await expect.poll(more).not.toBeNull();
    await expect.poll(() => document.activeElement).toBe(more());

    await userEvent.keyboard('{Escape}');
    await expect.poll(more).toBeNull();
    expect(document.activeElement).toBe(text);
  });
});
