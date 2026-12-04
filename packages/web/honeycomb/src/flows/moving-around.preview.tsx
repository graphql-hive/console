import { useEffect, useState, type MouseEvent } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { sidebars, withCurrent, type Scope } from '../fixtures/navigation';
import { Sidebar, type SidebarEntry } from '../sidebar/sidebar';
import { Text } from '../text/text';
import * as preview from './flows.preview.css';

export const nav: NavPath = 'Flows/MovingAround';

type Location = { section: string; page?: string };

const home = (scope: Scope): Location => {
  const first = sidebars[scope].items[0];
  return { section: first?.label ?? '', page: first?.pages?.[0]?.label };
};

const storageKey = 'honeycomb-foundry:sidebar-collapsed';

function useStoredCollapsed() {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(storageKey) === 'true');
  useEffect(() => localStorage.setItem(storageKey, String(collapsed)), [collapsed]);
  return [collapsed, setCollapsed] as const;
}

function Place({ scope }: { scope: Scope }) {
  const [collapsed, setCollapsed] = useStoredCollapsed();
  const [locations, setLocations] = useState<Record<Scope, Location>>({
    organization: home('organization'),
    project: home('project'),
    target: home('target'),
  });
  const location = locations[scope];

  const go = (next: Location) => (event: MouseEvent<HTMLElement>) => {
    event.preventDefault();
    setLocations(all => ({ ...all, [scope]: next }));
  };
  // A section with pages opens on its first page.
  const wire = (entry: SidebarEntry): SidebarEntry => ({
    ...entry,
    onClick: go({ section: entry.label, page: entry.pages?.[0]?.label }),
    pages: entry.pages?.map(page => ({
      ...page,
      onClick: go({ section: entry.label, page: page.label }),
    })),
  });
  const places = withCurrent(sidebars[scope], location.section, location.page);

  return (
    <div className={preview.shell}>
      <Sidebar
        label={scope}
        items={places.items.map(wire)}
        footerItems={places.footerItems.map(wire)}
        collapsed={collapsed}
        onCollapsedChange={setCollapsed}
        collapseKeys={['⌘', '\\']}
      />
      <main className={preview.main}>
        <Text variant="overline" tone="tertiary">
          {location.page ? `${scope} / ${location.section}` : scope}
        </Text>
        <Text variant="title" render={<h1 />}>
          {location.page ?? location.section}
        </Text>
      </main>
    </div>
  );
}

export const InAPlace = createPreview({
  controls: defineControls({
    scope: { type: 'radio', options: ['organization', 'project', 'target'], default: 'target' },
  }),
  render: values => <Place scope={values.scope} />,
});
