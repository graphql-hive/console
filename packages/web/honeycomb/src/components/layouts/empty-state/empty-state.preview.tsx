import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { EmptyHive } from './empty-hive';
import { EmptyState } from './empty-state';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Layouts/EmptyState';

const noop = () => {};

export const Playground = createPreview({
  controls: defineControls({
    size: { type: 'radio', options: ['page', 'block'], default: 'page' },
    title: { type: 'text', default: 'No targets yet' },
    illustration: { type: 'boolean', default: true },
    action: { type: 'boolean', default: true },
    docsLink: { type: 'boolean', default: false },
    setUp: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <div className={foundationsStyles.reading}>
        <EmptyState
          size={values.size}
          title={values.title}
          illustration={values.illustration ? undefined : false}
          action={values.action ? { label: 'Create target', onClick: noop } : undefined}
          docsLink={values.docsLink ? { label: 'Read the docs', href: '#' } : undefined}
          setUp={
            values.setUp ? (
              <div className={foundationsStyles.placeholder}>Set-up steps</div>
            ) : undefined
          }
        >
          A target is one place this project&apos;s schema is published to, such as production or
          staging. Create the first one to start publishing.
        </EmptyState>
      </div>
    </div>
  ),
});

export const Hive = createPreview({
  controls: defineControls({
    size: { type: 'radio', options: ['page', 'block'], default: 'page' },
    animated: { type: 'boolean', default: true },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <EmptyHive size={values.size} animated={values.animated} />
    </div>
  ),
});
