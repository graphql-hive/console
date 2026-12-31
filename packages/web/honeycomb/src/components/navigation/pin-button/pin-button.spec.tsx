import { fireEvent, render, screen } from '@testing-library/react';
import { pinButtonLabels } from '../../../fixtures/labels';
import { usePins } from '../../../fixtures/pins';
import { PinButton } from './pin-button';

const page = 'storefront-api/production';

function Pinned() {
  const pins = usePins('acme');
  return (
    <PinButton
      labels={pinButtonLabels}
      pinned={pins.ids.includes(page)}
      page="Insights"
      groups={pins.groups}
      group={pins.groupOf(page)}
      onPinnedChange={next => pins.setPinned(page, next)}
      onGroupChange={group => pins.move(page, group)}
      onCreateGroup={name => pins.createGroupWith(name, page)}
    />
  );
}

describe('PinButton', () => {
  it('moves through the groups from the filter, and Enter hands the focus to the button', async () => {
    render(<Pinned />);
    const button = screen.getByRole('button', { name: pinButtonLabels.pin });
    fireEvent.click(button);
    fireEvent.click(await screen.findByRole('button', { name: pinButtonLabels.change }));

    const filter = await screen.findByRole('combobox');
    expect(document.activeElement).toBe(filter);

    fireEvent.keyDown(filter, { key: 'ArrowDown' });
    fireEvent.keyDown(filter, { key: 'ArrowDown' });
    fireEvent.keyDown(filter, { key: 'ArrowUp' });
    const active = document.getElementById(filter.getAttribute('aria-activedescendant') ?? '');
    expect(active).toBe(screen.getAllByRole('option', { name: /On-call/ })[0]);
    expect(document.activeElement).toBe(filter);

    fireEvent.keyDown(filter, { key: 'Enter' });

    expect(document.activeElement).toBe(button);
    expect((await screen.findByRole('status')).textContent).toBe(
      pinButtonLabels.pinnedTo('On-call'),
    );
  });
});
