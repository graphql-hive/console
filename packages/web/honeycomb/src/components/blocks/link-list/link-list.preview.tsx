import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { BlockStage, BlockStates } from '../../../fixtures/block-states';
import {
  expiringTokens,
  expiringTokensEdge,
  openTickets,
  openTicketsEdge,
} from '../../../fixtures/tokens';
import { LinkList } from './link-list';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/LinkList';

const ticketsLabel = 'Support tickets';
const ticketsFooter = { href: '#/acme/support', children: 'All tickets' };

export const Playground = createPreview({
  controls: defineControls({
    variant: { type: 'radio', options: ['open', 'panel', 'tray'], default: 'panel' },
    wide: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <BlockStage
        label={ticketsLabel}
        size={values.wide ? 'm' : 's'}
        variant={values.variant}
        footer={ticketsFooter}
      >
        <LinkList items={openTickets} />
      </BlockStage>
    </div>
  ),
});

export const TicketsStates = createPreview(() => (
  <BlockStates
    label={ticketsLabel}
    layout="wrap"
    states={[
      { kind: 'empty', text: 'No open tickets.' },
      { kind: 'no-access', text: 'You don’t have permission to manage support tickets.' },
      'loading',
      'error',
    ]}
  />
));

export const TicketsEdgeContent = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.wrap}>
      <BlockStage label={ticketsLabel}>
        <LinkList items={openTicketsEdge} />
      </BlockStage>
      <BlockStage label={ticketsLabel} size="m">
        <LinkList items={openTicketsEdge} />
      </BlockStage>
    </div>
  </div>
));

const tokensLabel = 'Access tokens expiring';
const tokensFooter = { href: '#/acme/settings/access-tokens', children: 'All access tokens' };

export const TokensPlayground = createPreview({
  controls: defineControls({
    variant: { type: 'radio', options: ['open', 'panel', 'tray'], default: 'panel' },
    wide: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <BlockStage
        label={tokensLabel}
        size={values.wide ? 'm' : 's'}
        variant={values.variant}
        footer={tokensFooter}
      >
        <LinkList font="codeSmall" endTone="warning" items={expiringTokens} />
      </BlockStage>
    </div>
  ),
});

export const TokensStates = createPreview(() => (
  <BlockStates
    label={tokensLabel}
    layout="wrap"
    states={[
      { kind: 'empty', text: 'No tokens expire in the next 30 days.' },
      { kind: 'no-access', text: 'You don’t have permission to manage access tokens.' },
      'loading',
      'error',
    ]}
  />
));

export const TokensEdgeContent = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.wrap}>
      <BlockStage label={tokensLabel}>
        <LinkList font="codeSmall" endTone="warning" items={expiringTokensEdge} />
      </BlockStage>
      <BlockStage label={tokensLabel} size="m">
        <LinkList font="codeSmall" endTone="warning" items={expiringTokensEdge} />
      </BlockStage>
    </div>
  </div>
));
