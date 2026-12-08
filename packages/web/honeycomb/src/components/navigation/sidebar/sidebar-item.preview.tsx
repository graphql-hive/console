import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { iconNames } from '@graphql-hive/honeycomb-primitives';
import { SidebarItem, SidebarPageItem } from './sidebar-item';
import { foundationsStyles } from '../../../foundations/foundations.css';
import { sidebarPreviewStyles } from './sidebar.preview.css';

export const nav: NavPath = 'Navigation/Sidebar';

export const ItemPlayground = createPreview({
  controls: defineControls({
    label: { type: 'text', default: 'Insights' },
    icon: { type: 'select', options: iconNames, default: 'chart-line-up' },
    current: { type: 'boolean', default: false },
    collapsed: { type: 'boolean', default: false },
    shortcutKey: { type: 'text', default: '' },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <div className={sidebarPreviewStyles.rail}>
        <SidebarItem
          href="#insights"
          icon={values.icon}
          current={values.current}
          collapsed={values.collapsed}
          shortcutKey={values.shortcutKey || undefined}
        >
          {values.label}
        </SidebarItem>
      </div>
    </div>
  ),
});

export const Items = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={sidebarPreviewStyles.pair}>
      <div className={sidebarPreviewStyles.rail}>
        <SidebarItem href="#overview" icon="house">
          Overview
        </SidebarItem>
        <SidebarItem href="#schema" icon="tree-structure" current>
          Schema
        </SidebarItem>
        <SidebarItem href="#checks" icon="check-circle" shortcutKey="C">
          Checks
        </SidebarItem>
        <SidebarItem href="#long" icon="chart-line-up">
          A label too long for the sidebar to show
        </SidebarItem>
      </div>
      <div className={sidebarPreviewStyles.collapsedRail}>
        <SidebarItem href="#overview" icon="house" collapsed>
          Overview
        </SidebarItem>
        <SidebarItem href="#schema" icon="tree-structure" collapsed current>
          Schema
        </SidebarItem>
        <SidebarItem href="#checks" icon="check-circle" collapsed shortcutKey="C">
          Checks
        </SidebarItem>
      </div>
    </div>
  </div>
));

export const PageItems = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={sidebarPreviewStyles.pages}>
      <SidebarPageItem href="#operations">Operations</SidebarPageItem>
      <SidebarPageItem href="#clients" current>
        Clients
      </SidebarPageItem>
      <SidebarPageItem href="#long">Schema coordinates and their usage over time</SidebarPageItem>
    </div>
  </div>
));
