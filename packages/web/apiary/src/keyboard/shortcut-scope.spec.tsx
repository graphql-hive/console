import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

vi.mock('@tanstack/react-virtual', () => ({
  useVirtualizer: () => ({
    getVirtualItems: () => [],
    getTotalSize: () => 0,
    measureElement: () => undefined,
    scrollToIndex: () => undefined,
  }),
}));

const { ApiaryProvider } = await import('../state/apiary-provider');
const { useInstanceAttr } = await import('../state');
const { createTestStore } = await import('../test-utils/render-with-provider');
const { SchemaTree } = await import('../components/bricks/schema-tree/schema-tree');

/** jsdom is not an Apple platform, so Mod is Control here. */
const toggleKeys = { key: 'l', ctrlKey: true, shiftKey: true };

const renderTwoTrees = () => {
  const first = createTestStore();
  const second = createTestStore();

  render(
    <>
      <ApiaryProvider store={first} theme={false}>
        <SchemaTree />
      </ApiaryProvider>
      <ApiaryProvider store={second} theme={false}>
        <SchemaTree />
      </ApiaryProvider>
    </>,
  );

  // With no schema each tree renders only its empty state, inside its marker.
  const [firstRoot, secondRoot] = screen.getAllByText('No schema loaded.');
  if (!firstRoot || !secondRoot) throw new Error('expected two trees');

  return { first, second, firstRoot, secondRoot };
};

describe('keyboard shortcuts across providers', () => {
  it('reaches the tree whose instance has focus', () => {
    const { first, second, firstRoot } = renderTwoTrees();

    fireEvent.keyDown(firstRoot, toggleKeys);

    expect(first.getState().showFieldTypes).toBe(true);
    expect(second.getState().showFieldTypes).toBe(false);
  });

  it('remembers the last instance used once focus leaves it', () => {
    const { first, second, firstRoot } = renderTwoTrees();

    fireEvent.pointerDown(firstRoot);
    fireEvent.keyDown(document, toggleKeys);

    expect(first.getState().showFieldTypes).toBe(true);
    expect(second.getState().showFieldTypes).toBe(false);
  });

  it('routes from a custom brick that claims its instance', () => {
    const CustomBrick = () => (
      <button type="button" {...useInstanceAttr()}>
        custom
      </button>
    );
    const first = createTestStore();
    const second = createTestStore();

    render(
      <>
        <ApiaryProvider store={first} theme={false}>
          <SchemaTree />
          <CustomBrick />
        </ApiaryProvider>
        <ApiaryProvider store={second} theme={false}>
          <SchemaTree />
        </ApiaryProvider>
      </>,
    );

    fireEvent.keyDown(screen.getByRole('button', { name: 'custom' }), toggleKeys);

    expect(first.getState().showFieldTypes).toBe(true);
    expect(second.getState().showFieldTypes).toBe(false);
  });

  it('falls back to the newest tree before any interaction', () => {
    const { first, second } = renderTwoTrees();

    fireEvent.keyDown(document, toggleKeys);

    expect(second.getState().showFieldTypes).toBe(true);
    expect(first.getState().showFieldTypes).toBe(false);
  });
});
