import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { PageHead } from './page-head';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Layouts/PageHead';

export const Playground = createPreview({
  controls: defineControls({
    size: { type: 'radio', options: ['report', 'hero'], default: 'report' },
    titleKind: { type: 'radio', options: ['statement', 'name'], default: 'statement' },
    overline: { type: 'text', default: 'Schema · Last 7 days' },
    highlight: { type: 'text', default: '' },
    title: {
      type: 'text',
      default: 'The users subgraph, with this week’s traffic beside its fields.',
    },
    lede: { type: 'boolean', default: true },
    docsLink: { type: 'boolean', default: false },
    back: { type: 'boolean', default: false },
    loading: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <div className={foundationsStyles.reading}>
        <PageHead
          size={values.size}
          titleKind={values.titleKind}
          overline={values.overline}
          highlight={values.highlight || undefined}
          title={values.title}
          lede={
            values.lede
              ? 'This subgraph’s own published SDL, before composition. Requests are counted on the composed graph, so a field shared with another subgraph shows the total for that field.'
              : undefined
          }
          docsLink={values.docsLink ? { href: '#', children: 'How subgraphs compose' } : undefined}
          back={values.back ? { href: '#', children: 'Subgraphs' } : undefined}
          loading={values.loading}
        />
      </div>
    </div>
  ),
});

export const Name = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.reading}>
      <PageHead
        size="hero"
        titleKind="name"
        overline="Organization"
        title="Dashboard"
        lede="What changed in your projects since you were last here."
      />
    </div>
  </div>
));
