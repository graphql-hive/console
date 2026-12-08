import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Text } from '@graphql-hive/honeycomb-primitives';
import { Sidebar } from '../components/navigation/sidebar/sidebar';
import { sidebarLabels } from '../fixtures/labels';
import type { Scope } from '../fixtures/navigation';
import { usePlace } from '../fixtures/use-place';
import { flowsPreviewStyles } from './flows.preview.css';

export const nav: NavPath = 'Flows/MovingAround';

function Place({ scope }: { scope: Scope }) {
  const { location, collapsed, setCollapsed, items, footerItems } = usePlace(scope);

  return (
    <div className={flowsPreviewStyles.shell}>
      <Sidebar
        labels={sidebarLabels}
        label={scope}
        items={items}
        footerItems={footerItems}
        collapsed={collapsed}
        onCollapsedChange={setCollapsed}
        collapseKeys={['⌘', '\\']}
      />
      <main className={flowsPreviewStyles.main}>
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
