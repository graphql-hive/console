import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner } from '@graphql-hive/honeycomb-primitives';
import { dismissLabel } from '../../../fixtures/labels';
import { Stack } from '../../layouts/stack/stack';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Primitives/Banner';

export const Playground = createPreview({
  controls: defineControls({
    tone: { type: 'radio', options: ['info', 'warning', 'danger', 'success'], default: 'info' },
    lead: { type: 'text', default: 'Composition is running' },
    children: { type: 'text', default: 'for 3 subgraphs. This usually takes under a minute.' },
    dismissible: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <div className={foundationsStyles.wide}>
        <Banner
          tone={values.tone}
          lead={values.lead}
          dismiss={
            values.dismissible ? { label: dismissLabel, onClick: () => undefined } : undefined
          }
        >
          {values.children}
        </Banner>
      </div>
    </div>
  ),
});

export const Tones = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.wide}>
      <Stack gap={3}>
        <Banner tone="info" lead="Composition is running">
          for 3 subgraphs. This usually takes under a minute.
        </Banner>
        <Banner tone="warning" lead="Product.legacyId is deprecated">
          and 4 clients still request it.
        </Banner>
        <Banner tone="danger" lead="Check failed:">
          2 breaking changes would affect production clients.
        </Banner>
        <Banner tone="success" lead="Schema published">
          to production 2 minutes ago.
        </Banner>
      </Stack>
    </div>
  </div>
));

export const WithLinkActionAndDismiss = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.wide}>
      <Stack gap={3}>
        <Banner
          tone="warning"
          lead="Product.legacyId is deprecated"
          link={{ href: '#clients', label: 'See clients' }}
        >
          and 4 clients still request it.
        </Banner>
        <Banner
          tone="danger"
          lead="Check failed:"
          action={{ label: 'Review', onClick: () => undefined }}
        >
          2 breaking changes would affect production clients.
        </Banner>
        <Banner
          tone="info"
          lead="A new composition version is available."
          dismiss={{ label: dismissLabel, onClick: () => undefined }}
        >
          Nothing changes until you move to it.
        </Banner>
      </Stack>
    </div>
  </div>
));
