import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { BlockMessage } from '../block-message/block-message';
import { Block } from '../block/block';
import { projectRows, projectRowsEdge } from '../fixtures/projects';
import { ProjectList, type ProjectListProps } from './project-list';
import { blockPreviewStyles } from '../block/block.preview.css';
import { projectListPreviewStyles } from './project-list.preview.css';

export const nav: NavPath = 'Blocks/ProjectList';

type Size = NonNullable<ProjectListProps['size']>;
const sizes: Size[] = ['full', 'm', 's'];
const footer = { href: '#/acme/projects', children: 'All projects' };

export const Playground = createPreview({
  controls: defineControls({
    size: { type: 'radio', options: sizes, default: 'full' },
    variant: { type: 'radio', options: ['open', 'panel', 'tray'], default: 'panel' },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <div className={projectListPreviewStyles.width[values.size]}>
        <Block label="Projects" count={12} variant={values.variant} footer={footer}>
          <ProjectList size={values.size} items={projectRows} />
        </Block>
      </div>
    </div>
  ),
});

export const Sizes = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={projectListPreviewStyles.sizes}>
      {sizes.map(size => (
        <div key={size} className={projectListPreviewStyles.width[size]}>
          <Block label="Projects" count={12} variant="panel" footer={footer}>
            <ProjectList size={size} items={projectRows} />
          </Block>
        </div>
      ))}
    </div>
  </div>
));

export const States = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={projectListPreviewStyles.sizes}>
      <div className={projectListPreviewStyles.width.m}>
        <Block label="Projects" variant="panel">
          <BlockMessage kind="empty" icon={false}>
            No projects yet.
          </BlockMessage>
        </Block>
      </div>
      <div className={projectListPreviewStyles.width.m}>
        <Block label="Projects" variant="panel" loading skeleton="rows" />
      </div>
      <div className={projectListPreviewStyles.width.m}>
        <Block label="Projects" variant="panel">
          <BlockMessage
            kind="error"
            icon={false}
            action={{ label: 'Try again', onClick: () => undefined }}
          >
            Projects could not be loaded.
          </BlockMessage>
        </Block>
      </div>
    </div>
  </div>
));

export const EdgeContent = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={projectListPreviewStyles.sizes}>
      {sizes.map(size => (
        <div key={size} className={projectListPreviewStyles.width[size]}>
          <Block label="Projects" count={3} variant="panel">
            <ProjectList size={size} items={projectRowsEdge} />
          </Block>
        </div>
      ))}
    </div>
  </div>
));
