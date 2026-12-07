import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { blockLabels } from '../fixtures/labels';
import { SegmentedControl } from '../segmented-control/segmented-control';
import { Stack } from '../stack/stack';
import { PageSectionHead, SectionHead } from './section-head';
import { foundationsStyles } from '../foundations/foundations.css';

export const nav: NavPath = 'Layout/SectionHead';

const noop = () => {};
const menuItems = [
  { label: 'Rename', icon: 'pencil-simple', onSelect: noop },
  { label: 'Remove', tone: 'danger', onSelect: noop },
] as const;

export const Playground = createPreview({
  controls: defineControls({
    label: { type: 'text', default: 'Targets' },
    count: { type: 'boolean', default: false },
    rule: { type: 'boolean', default: true },
    meta: { type: 'boolean', default: false },
    link: { type: 'boolean', default: false },
    control: { type: 'boolean', default: false },
    edit: { type: 'boolean', default: false },
    menu: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <div className={foundationsStyles.reading}>
        <SectionHead
          label={values.label}
          count={values.count ? 3 : undefined}
          rule={values.rule}
          meta={values.meta ? 'last 7 days' : undefined}
          link={values.link ? { href: '#', children: 'View all' } : undefined}
          edit={
            values.edit ? { label: blockLabels.edit(values.label), items: menuItems } : undefined
          }
          menu={
            values.menu ? { label: blockLabels.more(values.label), items: menuItems } : undefined
          }
          control={
            values.control ? (
              <SegmentedControl
                aria-label="Time range"
                size="sm"
                defaultValue="7d"
                options={[
                  { value: '1d', label: '1d' },
                  { value: '7d', label: '7d' },
                ]}
              />
            ) : undefined
          }
        />
      </div>
    </div>
  ),
});

export const PageSections = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.reading}>
      <Stack gap={12}>
        <Stack gap={4}>
          <PageSectionHead label="Targets" link={{ href: '#', children: 'All targets' }} />
          <div className={foundationsStyles.placeholder}>Block</div>
        </Stack>
        <Stack gap={4}>
          <PageSectionHead label="Recent activity" />
          <div className={foundationsStyles.placeholder}>Block</div>
        </Stack>
      </Stack>
    </div>
  </div>
));
