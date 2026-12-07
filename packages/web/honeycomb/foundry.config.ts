import { defineConfig } from 'react-foundry';
import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';

export default defineConfig({
  previews: 'src/**/*.preview.tsx',
  title: 'Honeycomb',
  port: 5175,
  nav: [
    {
      label: 'Foundations',
      children: [{ label: 'Colors' }, { label: 'Typography' }, { label: 'Scale' }],
    },
    {
      label: 'Layout',
      children: [
        { label: 'Stack' },
        { label: 'Row' },
        { label: 'Grid' },
        { label: 'ScrollArea' },
        { label: 'Page' },
        { label: 'MarginNote' },
        { label: 'PageHead' },
        { label: 'SectionHead' },
        { label: 'ControlsRow' },
      ],
    },
    {
      label: 'Primitives',
      children: [
        { label: 'Button' },
        { label: 'Icon' },
        { label: 'Link' },
        { label: 'Text' },
        { label: 'Logo' },
      ],
    },
    {
      label: 'Labels',
      children: [
        { label: 'Tag' },
        { label: 'Status' },
        { label: 'CodeLabel' },
        { label: 'Facts' },
        { label: 'Count' },
        { label: 'Kbd' },
        { label: 'Avatar' },
      ],
    },
    {
      label: 'Navigation',
      children: [
        { label: 'Tabs' },
        { label: 'Sidebar' },
        { label: 'ContextButton' },
        { label: 'Navigator' },
        { label: 'CommandMenu' },
        { label: 'ActivityPanel' },
        { label: 'FeedbackPanel' },
        { label: 'SearchTrigger' },
        { label: 'UserMenu' },
        { label: 'Header' },
        { label: 'PinButton' },
        { label: 'DropdownButton' },
        { label: 'PageToolbar' },
      ],
    },
    {
      label: 'Surfaces',
      children: [
        { label: 'Card' },
        { label: 'Block' },
        { label: 'RowShell' },
        { label: 'Accordion' },
      ],
    },
    {
      label: 'Blocks',
      children: [
        { label: 'ProjectList' },
        { label: 'TargetList' },
        { label: 'Members' },
        { label: 'AttentionList' },
        { label: 'ChecksList' },
        { label: 'VersionList' },
        { label: 'MetricAlert' },
      ],
    },
    {
      label: 'Feedback',
      children: [
        { label: 'Banner' },
        { label: 'BlockMessage' },
        { label: 'EmptyState' },
        { label: 'Explainer' },
        { label: 'Toast' },
      ],
    },
    {
      label: 'Floating',
      children: [
        { label: 'Tooltip' },
        { label: 'Popover' },
        { label: 'Dialog' },
        { label: 'ShortcutsList' },
        { label: 'Menu' },
        { label: 'MenuTabs' },
      ],
    },
    {
      label: 'Data',
      children: [
        { label: 'Stat' },
        { label: 'MetricCard' },
        { label: 'Sparkline' },
        { label: 'Table' },
        { label: 'Bars' },
        { label: 'OperationList' },
        { label: 'Legend' },
        { label: 'ChartParts' },
        { label: 'TimeSeries' },
        { label: 'CoordinateUsagePanel' },
      ],
    },
    {
      label: 'Filters',
      children: [
        { label: 'FilterRow' },
        { label: 'FilterMenu' },
        { label: 'FilterPanel' },
        { label: 'DateRangeMenu' },
        { label: 'DateRangeCalendar' },
        { label: 'SaveFilterPanel' },
        { label: 'SavedFilterList' },
      ],
    },
    {
      label: 'Flows',
      children: [
        { label: 'MovingAround' },
        { label: 'Tasks' },
        { label: 'MultiStepForm' },
        { label: 'FilterAReport' },
      ],
    },
    { label: 'Screens', children: [{ label: 'Shell' }, { label: 'Layouts' }] },
    {
      label: 'Forms',
      children: [
        { label: 'Form' },
        { label: 'Steps' },
        { label: 'ReviewRows' },
        { label: 'Field' },
        { label: 'Input' },
        { label: 'SearchField' },
        { label: 'Textarea' },
        { label: 'Checkbox' },
        { label: 'RadioGroup' },
        { label: 'Toggle' },
        { label: 'SettingRow' },
        { label: 'Slider' },
        { label: 'SegmentedControl' },
      ],
    },
  ],
  theme: {
    colors: {
      light: { canvas: 'var(--hc-bg-canvas)' },
      dark: { canvas: 'var(--hc-bg-canvas)' },
    },
  },
  viteConfig: {
    plugins: [vanillaExtractPlugin()],
  },
});
