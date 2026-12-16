import { fireEvent, render } from '@testing-library/react';
import { navigatorLabels } from '../../../fixtures/labels';
import { usePins } from '../../../fixtures/pins';
import { memberships, projectsOf } from '../../../fixtures/places';
import { ContextButton } from '../context-button/context-button';
import { Navigator } from './navigator';

Element.prototype.scrollIntoView = () => undefined;
// Base UI's scroll area asks for these once a ResizeObserver exists.
Element.prototype.getAnimations = () => [];
vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);

const noop = () => undefined;

function Pins() {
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
      pins={pins.navigator({ onOpen: noop, onCopyLink: noop })}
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
});
