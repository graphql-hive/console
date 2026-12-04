import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { iconNames } from '../icon/icon';
import { SidebarItem, SidebarPageItem } from './sidebar-item';
import * as foundations from '../foundations/foundations.css';
import * as preview from './sidebar.preview.css';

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
    <div className={foundations.page}>
      <div className={preview.rail}>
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
  <div className={foundations.page}>
    <div className={preview.pair}>
      <div className={preview.rail}>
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
      <div className={preview.collapsedRail}>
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
  <div className={foundations.page}>
    <div className={preview.pages}>
      <SidebarPageItem href="#operations">Operations</SidebarPageItem>
      <SidebarPageItem href="#clients" current>
        Clients
      </SidebarPageItem>
      <SidebarPageItem href="#long">Schema coordinates and their usage over time</SidebarPageItem>
    </div>
  </div>
));
