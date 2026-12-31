import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { BlockStage, BlockStates } from '../../../fixtures/block-states';
import { projectRows, projectRowsEdge } from '../../../fixtures/projects';
import { ProjectList, type ProjectListProps } from './project-list';
import { blockPreviewStyles } from '../block/block.preview.css';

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
      <BlockStage
        label="Projects"
        count={12}
        size={values.size}
        variant={values.variant}
        footer={footer}
      >
        <ProjectList size={values.size} items={projectRows} />
      </BlockStage>
    </div>
  ),
});

export const Sizes = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.stack}>
      {sizes.map(size => (
        <BlockStage key={size} label="Projects" count={12} size={size} footer={footer}>
          <ProjectList size={size} items={projectRows} />
        </BlockStage>
      ))}
    </div>
  </div>
));

export const States = createPreview(() => (
  <BlockStates
    label="Projects"
    size="m"
    states={[{ kind: 'empty', text: 'No projects yet.' }, 'loading', 'error']}
  />
));

export const EdgeContent = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.stack}>
      {sizes.map(size => (
        <BlockStage key={size} label="Projects" count={3} size={size}>
          <ProjectList size={size} items={projectRowsEdge} />
        </BlockStage>
      ))}
    </div>
  </div>
));
