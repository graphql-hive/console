import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Grid } from '@graphql-hive/honeycomb-primitives';
import { HeldSegmentedControl } from '../../../fixtures/held-segmented-control';
import { clientShares, trafficStats } from '../../../fixtures/insights';
import { blockLabels, dataBlockLabels } from '../../../fixtures/labels';
import { Bars } from '../../data/bars/bars';
import { StatGroup } from '../stat-group/stat-group';
import { Block, type BlockProps } from './block';
import { foundationsStyles } from '../../../foundations/foundations.css';
import { blockPreviewStyles } from './block.preview.css';

export const nav: NavPath = 'Blocks/Block';

const noop = () => {};
type Variant = NonNullable<BlockProps['variant']>;

const clients = <Bars items={clientShares} />;

// The Card style menu behind the pencil, as on a screen-only block.
function Styled({
  quiet = true,
  ...props
}: Omit<BlockProps, 'menu'> & { variant: Variant; quiet?: boolean }): ReactElement {
  const [style, setStyle] = useState<Variant>(props.variant);
  const labels = dataBlockLabels(props.label);
  return (
    <Block
      {...props}
      variant={style}
      onVariantChange={setStyle}
      styleLabels={labels}
      menu={quiet ? undefined : { quiet: false, label: labels.edit, items: [] }}
    />
  );
}

export const Playground = createPreview({
  controls: defineControls({
    variant: { type: 'radio', options: ['open', 'panel', 'tray'], default: 'open' },
    loading: { type: 'boolean', default: false },
    skeleton: { type: 'select', options: ['rows', 'chart', 'stat', 'list'], default: 'list' },
    menu: { type: 'boolean', default: true },
    quiet: { type: 'boolean', default: true },
    control: { type: 'boolean', default: false },
    scope: { type: 'boolean', default: false },
    filters: { type: 'boolean', default: false },
    subLine: { type: 'boolean', default: false },
    description: { type: 'boolean', default: false },
    footer: { type: 'boolean', default: true },
  }),
  render: values => {
    const shared = {
      label: 'Clients',
      meta: values.control ? undefined : 'last 7 days',
      loading: values.loading,
      skeleton: values.skeleton,
      scope: values.scope ? 'storefront-api / production' : undefined,
      filters: values.filters ? '2 filters · last 7 days' : undefined,
      subLine: values.subLine ? 'storefront-api / production' : undefined,
      description: values.description
        ? 'Share of requests by client name. Send a name and version with each request to tell them apart.'
        : undefined,
      footer: values.footer ? { href: '#', children: 'All 21 clients' } : undefined,
      control: values.control ? (
        <HeldSegmentedControl
          aria-label="Group by"
          size="sm"
          start="clients"
          options={[
            { value: 'clients', label: 'Clients' },
            { value: 'versions', label: 'Versions' },
          ]}
        />
      ) : undefined,
      children: clients,
    };
    return (
      <div className={foundationsStyles.page}>
        <div className={foundationsStyles.reading}>
          {values.menu ? (
            <Styled
              key={values.variant}
              {...shared}
              variant={values.variant}
              quiet={values.quiet}
            />
          ) : (
            <Block {...shared} variant={values.variant} />
          )}
        </div>
      </div>
    );
  },
});

/** The three card styles. Hover a block or Tab into it for its pencil. */
export const Variants = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <Grid columns={3} gap={8}>
      {(['open', 'panel', 'tray'] as const).map(variant => (
        <Styled
          key={variant}
          variant={variant}
          label="Clients"
          meta="last 7 days"
          footer={{ href: '#', children: 'All 21 clients' }}
        >
          {clients}
        </Styled>
      ))}
    </Grid>
  </div>
));

/**
 * The footer link of a block. Hover or Tab to one: the words darken, and the arrow of a link to
 * another page moves along.
 */
export const Footer = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <Grid columns={3} gap={8}>
      <Block variant="panel" label="Clients" footer={{ href: '#', children: 'All 21 clients' }}>
        {clients}
      </Block>
      <Block
        variant="panel"
        label="Clients"
        footer={{ href: '#', kind: 'external', children: 'Read the docs' }}
      >
        {clients}
      </Block>
      <Block
        variant="panel"
        label="Members"
        footer={{ href: '#', kind: 'add', children: 'Invite member' }}
      >
        {clients}
      </Block>
    </Grid>
  </div>
));

export const Loading = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <Grid columns={4} gap={8}>
      <Block label="Schema checks" loading skeleton="rows" />
      <Block label="Requests" loading skeleton="chart" />
      <Block label="Failure rate" loading skeleton="stat" />
      <Block label="Clients" loading skeleton="list" />
    </Grid>
  </div>
));

/** A long label, every line the block can have, and content that fills a tray. */
export const EdgeContent = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <Grid columns={2} gap={8}>
      <Block
        variant="tray"
        label="Traffic"
        scope="storefront-api / production"
        filters="2 filters · last 7 days"
        description="How much the graph was used, and how much of that went well."
        footer={{ href: '#', children: 'Open Insights' }}
      >
        <StatGroup items={trafficStats} />
      </Block>
      <Block
        label="Clients of the storefront-api project in production"
        count={21}
        subLine="storefront-api / production"
        description="Share of requests by client name. Send a name and version with each request to tell them apart, or every request is counted as unknown and the list stays short."
        menu={{
          label: blockLabels.more('Clients'),
          items: [{ label: 'Remove from dashboard', tone: 'danger', onSelect: noop }],
        }}
      >
        {clients}
      </Block>
    </Grid>
  </div>
));
