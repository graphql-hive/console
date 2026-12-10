import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { drawnTypes, typePages } from '../../../fixtures/schema-types';
import { TypeHead } from './type-head';
import { typePagePreviewStyles as styles } from './type-page.preview.css';

export const nav: NavPath = 'Blocks/TypeHead';

/** Figma's TypeHead for each kind of type Figma draws. `loading` keeps only what the link carries. */
export const Playground = createPreview({
  controls: defineControls({
    type: { type: 'radio', options: drawnTypes, default: 'User' },
    loading: { type: 'boolean', default: false },
  }),
  render: ({ type, loading }) => {
    const page = typePages[type]!;
    return (
      <div className={styles.content}>
        <TypeHead
          overline={page.overline}
          subgraphs={page.subgraphs}
          keyword={page.keyword}
          name={page.name}
          implements={page.implements}
          description={page.description}
          title={page.title}
          loading={loading}
        />
      </div>
    );
  },
});
