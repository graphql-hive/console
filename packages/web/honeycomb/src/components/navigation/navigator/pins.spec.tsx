import { fireEvent, render, screen } from '@testing-library/react';
import { navigatorLabels } from '../../../fixtures/labels';
import { usePins } from '../../../fixtures/pins';
import { memberships, projectsOf } from '../../../fixtures/places';
import { ContextButton } from '../context-button/context-button';
import { Navigator } from './navigator';

const noop = () => undefined;

function Pins({ onCopyLink = noop }: { onCopyLink?: () => void }) {
  const pins = usePins('acme');
  return (
    <Navigator
      labels={navigatorLabels}
      trigger={<ContextButton icon="buildings" project="acme" />}
      defaultOpen
      defaultView="pins"
      organization="acme"
      organizations={memberships}
      onOrganizationChange={noop}
      projects={projectsOf.acme ?? []}
      onOpen={noop}
      onOpenOverview={noop}
      pins={pins.navigator({ onOpen: noop, onCopyLink })}
    />
  );
}

const rows = () => [...document.querySelectorAll<HTMLElement>('[data-pin]')];

describe('Navigator pins', () => {
  it('unpins the focused row with Backspace and moves the focus to the next one', async () => {
    render(<Pins />);
    await vi.waitFor(() => expect(rows().length).toBeGreaterThan(1));
    const [first, second] = rows();
    await vi.waitFor(() => expect(document.activeElement).toBe(first));

    fireEvent.keyDown(first!, { key: 'Backspace' });

    expect(rows()).not.toContain(first);
    expect(document.activeElement).toBe(second);
    expect(rows()[0]).toBe(second);
  });

  it('moves the focused pin with Alt and an arrow, says so and keeps the focus on it', async () => {
    render(<Pins />);
    await vi.waitFor(() => expect(rows().length).toBeGreaterThan(1));
    const [first, second] = rows();
    await vi.waitFor(() => expect(document.activeElement).toBe(first));
    const moved = first!.dataset.pin;

    fireEvent.keyDown(first!, { key: 'ArrowDown', altKey: true });

    expect(
      rows()
        .map(row => row.dataset.pin)
        .slice(0, 2),
    ).toEqual([second!.dataset.pin, moved]);
    expect((document.activeElement as HTMLElement).dataset.pin).toBe(moved);
    expect(screen.getByText(/ moved to 2 of \d+ in /)).toBeTruthy();
  });

  it("presses a row's action from the keyboard: Right moves onto it and Enter presses it", async () => {
    const onCopyLink = vi.fn();
    render(<Pins onCopyLink={onCopyLink} />);
    await vi.waitFor(() => expect(rows().length).toBeGreaterThan(1));
    const [first] = rows();
    await vi.waitFor(() => expect(document.activeElement).toBe(first));

    fireEvent.keyDown(first!, { key: 'ArrowRight' });
    fireEvent.keyDown(first!, { key: 'Enter' });

    expect(onCopyLink).toHaveBeenCalledTimes(1);
  });
});
