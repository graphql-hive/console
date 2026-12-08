import type { AttentionEntry } from '../components/blocks/attention-list/attention-list';

/** What needs the person in `acme`, most urgent first. */
export const attentionRowsOverflow: AttentionEntry[] = [
  {
    icon: 'bell-ringing',
    title: 'Alert firing · error rate over 2%',
    subtitle: 'graphql-hive / production',
    time: '4 min ago',
    href: '#/acme/graphql-hive/production/alerts',
  },
  {
    icon: 'x-circle',
    title: 'Schema check failing',
    subtitle: 'storefront-api / staging',
    time: '18 min ago',
    href: '#/acme/storefront-api/staging/checks',
  },
  {
    icon: 'x-circle',
    title: 'Schema check failing',
    subtitle: 'graphql-hive / development',
    time: '2 h ago',
    href: '#/acme/graphql-hive/development/checks',
  },
  {
    icon: 'bell',
    tone: 'warning',
    title: 'Alert pending · error rate over 2%',
    subtitle: 'storefront-api / production',
    time: '6 min ago',
    href: '#/acme/storefront-api/production/alerts',
  },
  {
    icon: 'warning',
    tone: 'warning',
    title: 'ci-publish token',
    subtitle: 'acme · access tokens',
    time: 'expires 23 Nov',
    href: '#/acme/settings/tokens',
  },
];

export const attentionRows: AttentionEntry[] = [
  attentionRowsOverflow[0]!,
  attentionRowsOverflow[1]!,
  attentionRowsOverflow[4]!,
];

export const attentionRowsLong: AttentionEntry[] = [
  {
    ...attentionRows[0]!,
    title: 'Alert firing · p95 over 800 ms on GetCheckoutSessionWithLineItemsAndPromotions',
    subtitle:
      'payments-federation-gateway / a-project-with-a-long-name / production-eu-west-1-blue-green',
  },
  attentionRows[1]!,
  { ...attentionRows[2]!, title: 'deploy-preview-pipeline-integration token', href: undefined },
];
