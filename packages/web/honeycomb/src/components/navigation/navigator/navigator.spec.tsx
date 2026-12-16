import { fireEvent, render, screen } from '@testing-library/react';
import { navigatorLabels } from '../../../fixtures/labels';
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
const projects = projectsOf.acme ?? [];
const storefront = projects.findIndex(project => project.name === 'storefront-api');

function Places() {
  return (
    <Navigator
      labels={navigatorLabels}
      trigger={<ContextButton project="storefront-api" target="production" />}
      defaultOpen
      organization="acme"
      organizations={memberships}
      onOrganizationChange={noop}
      projects={projects}
      current={{ project: 'storefront-api', target: 'production', graph: 'default' }}
      onOpen={noop}
      onOpenOverview={noop}
    />
  );
}

const row = (column: number, index: number) =>
  document.querySelector<HTMLElement>(`[data-column="${column}"] [data-index="${index}"]`);

const press = (key: string) => fireEvent.keyDown(document.activeElement!, { key });

const opened = async () => {
  render(<Places />);
  await screen.findByRole('menu', { name: navigatorLabels.projects.title });
  await vi.waitFor(() => expect(document.activeElement).toBe(row(1, 0)));
};

describe('Navigator', () => {
  it('moves across the columns with Left and Right, to the row each column is on', async () => {
    await opened();

    press('ArrowRight');
    expect(document.activeElement).toBe(row(2, 0));

    press('ArrowLeft');
    press('ArrowLeft');
    expect(document.activeElement).toBe(row(0, storefront));

    press('ArrowRight');
    expect(document.activeElement).toBe(row(1, 0));
  });

  it('lists the targets of the project the Down arrow lands on', async () => {
    await opened();
    press('ArrowLeft');

    press('ArrowDown');

    const next = projects[storefront + 1]!;
    expect(document.activeElement).toBe(row(0, storefront + 1));
    const targets = screen.queryByRole('menu', { name: navigatorLabels.targets.list(next.name) });
    expect(targets).not.toBeNull();
  });
});
