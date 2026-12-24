import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { useDragSession, type DragSessionOptions } from './use-drag-session';

type Callbacks = Pick<DragSessionOptions<string>, 'onLift' | 'onMove' | 'onEnd'>;

function Grip(callbacks: Callbacks) {
  const { begin } = useDragSession<string>({ edge: 40, ...callbacks });
  return (
    <button type="button" onPointerDown={event => begin(event, 'block')}>
      Move
    </button>
  );
}

const setup = (onLift: Callbacks['onLift'] = () => undefined) => {
  const callbacks = { onLift: vi.fn(onLift), onMove: vi.fn(), onEnd: vi.fn() };
  render(<Grip {...callbacks} />);
  fireEvent.pointerDown(screen.getByRole('button', { name: 'Move' }), {
    button: 0,
    isPrimary: true,
    pointerId: 1,
    clientX: 100,
    clientY: 100,
  });
  return callbacks;
};

const moveTo = (clientX: number, clientY: number) =>
  fireEvent.pointerMove(window, { pointerId: 1, clientX, clientY });

let frames: FrameRequestCallback[] = [];
const runFrame = () => {
  const due = frames;
  frames = [];
  act(() => {
    for (const frame of due) {
      frame(0);
    }
  });
};

beforeEach(() => {
  frames = [];
  vi.stubGlobal('requestAnimationFrame', (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal('cancelAnimationFrame', () => {
    frames = [];
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useDragSession', () => {
  it('lifts only once the pointer has gone past the slop', () => {
    const { onLift, onMove, onEnd } = setup();

    moveTo(102, 102);
    expect(onLift).not.toHaveBeenCalled();

    moveTo(110, 100);
    expect(onLift).toHaveBeenCalledTimes(1);
    expect(onLift.mock.calls[0]![0]).toMatchObject({ data: 'block', lifted: true, x: 110 });
    expect(onMove).not.toHaveBeenCalled();

    moveTo(120, 100);
    expect(onMove).toHaveBeenCalledTimes(1);

    fireEvent.pointerUp(window, { pointerId: 1 });
    expect(onEnd).toHaveBeenCalledWith(expect.objectContaining({ lifted: true }), 'drop');
  });

  it('ends a press that never lifted without a lift', () => {
    const { onLift, onEnd } = setup();
    fireEvent.pointerUp(window, { pointerId: 1 });
    expect(onLift).not.toHaveBeenCalled();
    expect(onEnd).toHaveBeenCalledWith(expect.objectContaining({ lifted: false }), 'drop');
  });

  it('calls a lifted drag off on Escape and keeps the key from anything else', () => {
    const { onEnd } = setup();

    // Before the lift, Escape belongs to whatever else listens for it.
    expect(fireEvent.keyDown(window, { key: 'Escape' })).toBe(true);
    expect(onEnd).not.toHaveBeenCalled();

    moveTo(110, 100);
    expect(fireEvent.keyDown(window, { key: 'Escape' })).toBe(false);
    expect(onEnd).toHaveBeenCalledWith(expect.anything(), 'escape');

    fireEvent.pointerUp(window, { pointerId: 1 });
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it('scrolls the scroller while the pointer is held near its edge', () => {
    const scroller = document.createElement('div');
    scroller.getBoundingClientRect = () => ({ top: 0, bottom: 400 }) as DOMRect;
    scroller.scrollBy = vi.fn();
    const { onMove } = setup(() => scroller);

    moveTo(100, 200);
    runFrame();
    expect(scroller.scrollBy).not.toHaveBeenCalled();

    // 20px into the 40px edge at the bottom: a quarter of that per frame.
    moveTo(100, 380);
    onMove.mockClear();
    runFrame();
    expect(scroller.scrollBy).toHaveBeenLastCalledWith(0, 5);
    expect(onMove).toHaveBeenCalledTimes(1);

    moveTo(100, 10);
    runFrame();
    expect(scroller.scrollBy).toHaveBeenLastCalledWith(0, -8);

    fireEvent.pointerUp(window, { pointerId: 1 });
    runFrame();
    expect(scroller.scrollBy).toHaveBeenCalledTimes(2);
  });
});
