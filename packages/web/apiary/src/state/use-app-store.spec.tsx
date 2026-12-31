import { describe, expect, it, vi } from 'vitest';
import { act, render, renderHook, screen } from '@testing-library/react';
import { createTestStore } from '../test-utils/render-with-provider';
import { ApiaryProvider } from './apiary-provider';
import { useAppValue } from './use-app-store';

const wrapper =
  (store = createTestStore()) =>
  ({ children }: { children: React.ReactNode }) => (
    <ApiaryProvider store={store}>{children}</ApiaryProvider>
  );

describe('useAppValue', () => {
  it('reads the store the nearest provider created', () => {
    const store = createTestStore({ query: '{ seeded }' });
    const { result } = renderHook(() => useAppValue('query'), {
      wrapper: wrapper(store),
    });

    expect(result.current).toBe('{ seeded }');
  });

  it('throws with a usable message outside a provider', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(() => renderHook(() => useAppValue('query'))).toThrow(/inside an <ApiaryProvider>/);

    error.mockRestore();
  });
});

/**
 * The regression guard for the whole scoped-store change. Two vanilla stores are
 * independent by construction, so asserting that alone would pass even if the
 * React binding routed every component to one of them.
 */
describe('two providers on one page', () => {
  const renders = { a: 0, b: 0 };

  const Probe = ({ id }: { id: 'a' | 'b' }) => {
    renders[id] += 1;
    return <span data-testid={id}>{useAppValue('query')}</span>;
  };

  const texts = () => [screen.getByTestId('a').textContent, screen.getByTestId('b').textContent];

  it('keeps state, updates and render counts separate', () => {
    renders.a = 0;
    renders.b = 0;
    const a = createTestStore({ query: 'A' });
    const b = createTestStore({ query: 'B' });

    render(
      <>
        <ApiaryProvider store={a}>
          <Probe id="a" />
        </ApiaryProvider>
        <ApiaryProvider store={b}>
          <Probe id="b" />
        </ApiaryProvider>
      </>,
    );

    // A captured store would show the same text twice.
    expect(texts()).toEqual(['A', 'B']);

    const rendersABefore = renders.a;
    act(() => b.getState().setQuery('B2'));
    expect(texts()).toEqual(['A', 'B2']);
    // Writing to b must not re-render a, which a shared subscription would.
    expect(renders.a).toBe(rendersABefore);

    act(() => a.getState().setQuery('A2'));
    expect(texts()).toEqual(['A2', 'B2']);
  });
});
