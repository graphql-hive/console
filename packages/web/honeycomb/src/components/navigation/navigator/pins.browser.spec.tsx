import { navigatorLabels } from '../../../fixtures/labels';
import { usePins } from '../../../fixtures/pins';
import { memberships, projectsOf } from '../../../fixtures/places';
import { pointer } from '../../../testing/pointer';
import { render } from '../../../testing/render';
import { ContextButton } from '../context-button/context-button';
import { Navigator } from './navigator';
import { pinsStyles } from './pins.css';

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

// A composed style is several class names.
const gripSelector = `.${pinsStyles.grip.split(' ').join('.')}`;
const pin = (id: string) => document.querySelector<HTMLElement>(`[data-pin="${id}"]`)!;
const groupOf = (id: string) =>
  pin(id).closest('[role="group"]')?.getAttribute('aria-label') ?? undefined;

describe('Navigator pins', () => {
  it('moves a pin into the group it is dropped on', async () => {
    render(<Pins />);
    await expect.poll(() => pin('storefront-api/production')).not.toBeNull();
    // The panel opens with a transition. Rows are measured once it has settled.
    await Promise.all(document.getAnimations().map(animation => animation.finished));
    const moving = 'storefront-api/production';
    expect(groupOf(moving)).not.toBe('On-call');
    await pointer.hover(pin(moving));
    const grip = pin(moving).querySelector<HTMLElement>(gripSelector)!;
    await pointer.drag(grip, pin('alert:p95'), pin('insights:ios'));
    await expect.poll(() => groupOf(moving)).toBe('On-call');
  });
});
