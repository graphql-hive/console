import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { MarginNote } from './margin-note';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Layouts/MarginNote';

export const Playground = createPreview({
  controls: defineControls({
    tone: { type: 'radio', options: ['accent', 'neutral'], default: 'accent' },
    title: { type: 'text', default: "What's a target?" },
    link: { type: 'boolean', default: true },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <div className={foundationsStyles.narrow}>
        <MarginNote
          tone={values.tone}
          title={values.title}
          link={values.link ? { href: '#', children: 'Read the docs' } : undefined}
        >
          A target is one place a schema is published to, such as production or staging.
        </MarginNote>
      </div>
    </div>
  ),
});
