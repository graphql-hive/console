import type { ReactElement } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { ControlsRow } from '../components/layouts/controls-row/controls-row';
import { EmptyState } from '../components/layouts/empty-state/empty-state';
import { Grid } from '../components/layouts/grid/grid';
import { MarginNote } from '../components/layouts/margin-note/margin-note';
import { PageHead } from '../components/layouts/page-head/page-head';
import { PageArticle, PageRail, PageWide } from '../components/layouts/page/page';
import { Stack } from '../components/layouts/stack/stack';
import { DropdownButton } from '../components/navigation/dropdown-button/dropdown-button';
import { Card } from '../components/primitives/card/card';
import { PageSectionHead, SectionHead } from '../components/primitives/section-head/section-head';
import { Text } from '../components/primitives/text/text';
import { FixtureShell } from './fixture-shell';
import { insightsBar, InsightsBlocks, insightsPageHead } from './insights';
import { foundationsStyles } from '../foundations/foundations.css';
import { layoutsPreviewStyles } from './layouts.preview.css';

export const nav: NavPath = 'Screens/Layouts';

const noop = () => {};

const stand = (kind: keyof typeof layoutsPreviewStyles.stand, name: string): ReactElement => (
  <div className={`${foundationsStyles.placeholder} ${layoutsPreviewStyles.stand[kind]}`}>
    {name}
  </div>
);

const section = (label: string, block: ReactElement, link?: string): ReactElement => (
  <Stack gap={4}>
    <PageSectionHead label={label} link={link ? { href: '#', children: link } : undefined} />
    {block}
  </Stack>
);

export const Wide = createPreview(() => (
  <FixtureShell scope="target" startOn={{ section: 'Insights', page: 'Overview' }}>
    {chrome => (
      <PageWide {...chrome} head={insightsPageHead} bar={insightsBar}>
        <InsightsBlocks />
      </PageWide>
    )}
  </FixtureShell>
));

export const Article = createPreview(() => (
  <FixtureShell scope="project" action={{ label: 'New target', icon: 'plus', onClick: noop }}>
    {chrome => (
      <PageArticle
        {...chrome}
        head={
          <PageHead
            size="hero"
            titleKind="name"
            overline="Project"
            title="Overview"
            lede="Where this project's schema is published, and what changed lately."
          />
        }
        notes={
          <>
            <MarginNote title="What's a target?" link={{ href: '#', children: 'Read the docs' }}>
              A target is one place a schema is published to, such as production or staging.
            </MarginNote>
            <MarginNote tone="neutral" title="Recently">
              Three schema versions were published this week.
            </MarginNote>
          </>
        }
      >
        {section(
          'Targets',
          <Grid columns={2} gap={8}>
            <Card>{stand('card', 'production')}</Card>
            <Card>{stand('card', 'staging')}</Card>
          </Grid>,
          'All targets',
        )}
        {section(
          'Alerts',
          <Card variant="tray">
            <EmptyState
              size="block"
              title="No alerts yet"
              action={{ label: 'Create alert', onClick: noop }}
            >
              An alert tells a channel when a schema changes. Create the first one to hear about
              changes as they happen.
            </EmptyState>
          </Card>,
        )}
      </PageArticle>
    )}
  </FixtureShell>
));

const types = ['Query', 'Mutation', 'Account', 'Cart', 'Order', 'Product', 'Review', 'Shipment'];

export const Rail = createPreview(() => (
  <FixtureShell scope="target" startOn={{ section: 'Schema', page: 'Schema' }}>
    {chrome => (
      <PageRail
        {...chrome}
        bar={
          <ControlsRow
            leading={
              <DropdownButton size="sm" icon="graph">
                API schema
              </DropdownButton>
            }
            trailing={
              <Text variant="body-dense" tone="tertiary">
                Updated 2 min ago
              </Text>
            }
          />
        }
        rail={
          <Stack gap={3}>
            <SectionHead label="Types" count={types.length} rule={false} />
            <ul className={layoutsPreviewStyles.index}>
              {types.map(name => (
                <li key={name}>
                  <Text variant="code" tone="secondary">
                    {name}
                  </Text>
                </li>
              ))}
            </ul>
          </Stack>
        }
      >
        {types.slice(0, 4).map(name => (
          <Stack key={name} gap={4}>
            <PageSectionHead label={name} />
            <Card>{stand('chart', 'Fields')}</Card>
          </Stack>
        ))}
      </PageRail>
    )}
  </FixtureShell>
));
