import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Bars } from '../bars/bars';
import { clientShares, trafficStats } from '../fixtures/insights';
import { blockLabels, cardStyleOptions } from '../fixtures/labels';
import { Grid } from '../grid/grid';
import { SegmentedControl } from '../segmented-control/segmented-control';
import { Stat } from '../stat/stat';
import { Block, type BlockProps } from './block';
import { foundationsStyles } from '../foundations/foundations.css';
import { blockPreviewStyles } from './block.preview.css';

export const nav: NavPath = 'Surfaces/Block';

const noop = () => {};
type Variant = NonNullable<BlockProps['variant']>;

const clients = <Bars items={clientShares} />;

// The Card style menu behind the pencil, as on a screen-only block.
function Styled(props: Omit<BlockProps, 'edit'> & { variant: Variant }): ReactElement {
  const [style, setStyle] = useState<string>(props.variant);
  return (
    <Block
      {...props}
      variant={style as Variant}
      edit={{
        label: blockLabels.edit(props.label),
        items: [
          {
            type: 'radio',
            label: blockLabels.cardStyle,
            value: style,
            onValueChange: setStyle,
            options: cardStyleOptions,
          },
        ],
      }}
    />
  );
}

export const Playground = createPreview({
  controls: defineControls({
    variant: { type: 'radio', options: ['open', 'panel', 'tray'], default: 'open' },
    loading: { type: 'boolean', default: false },
    skeleton: { type: 'select', options: ['rows', 'chart', 'stat', 'list'], default: 'list' },
    edit: { type: 'boolean', default: true },
    menu: { type: 'boolean', default: false },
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
      scope: values.scope ? 'graphql-hive / production' : undefined,
      filters: values.filters ? '2 filters · last 7 days' : undefined,
      subLine: values.subLine ? 'graphql-hive / production' : undefined,
      description: values.description
        ? 'Share of requests by client name. Send a name and version with each request to tell them apart.'
        : undefined,
      footer: values.footer ? { href: '#', children: 'All 21 clients' } : undefined,
      menu: values.menu
        ? {
            label: blockLabels.more('Clients'),
            items: [{ label: 'Remove from dashboard', tone: 'danger', onSelect: noop }] as const,
          }
        : undefined,
      control: values.control ? (
        <SegmentedControl
          aria-label="Group by"
          size="sm"
          defaultValue="clients"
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
          {values.edit ? (
            <Styled key={values.variant} {...shared} variant={values.variant} />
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
        scope="graphql-hive / production"
        filters="2 filters · last 7 days"
        description="How much the graph was used, and how much of that went well."
        footer={{ href: '#', children: 'Open Insights' }}
      >
        <Grid columns={4} gap={6}>
          {trafficStats.map(stat => (
            <Stat key={stat.label} {...stat} />
          ))}
        </Grid>
      </Block>
      <Block
        label="Clients of the storefront-api project in production"
        count={21}
        subLine="graphql-hive / production"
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
