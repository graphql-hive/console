import type { ReactElement } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { Card } from '../card/card';
import { ControlsRow } from '../controls-row/controls-row';
import { DropdownButton } from '../dropdown-button/dropdown-button';
import { EmptyState } from '../empty-state/empty-state';
import { Grid } from '../grid/grid';
import { MarginNote } from '../margin-note/margin-note';
import { PageHead } from '../page-head/page-head';
import { PageArticle, PageRail, PageWide } from '../page/page';
import { PageSectionHead, SectionHead } from '../section-head/section-head';
import { SegmentedControl } from '../segmented-control/segmented-control';
import { Stack } from '../stack/stack';
import { Text } from '../text/text';
import { FixtureShell } from './fixture-shell';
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

const range = (
  <DropdownButton size="sm" icon="calendar-blank">
    Last 7 days
  </DropdownButton>
);

export const Wide = createPreview(() => (
  <FixtureShell scope="target" startOn={{ section: 'Insights', page: 'Overview' }}>
    {chrome => (
      <PageWide
        {...chrome}
        head={
          <PageHead
            overline="Insights · Last 7 days"
            title="Traffic is steady, and two operations got slower this week."
            lede="Requests, latency and errors for every operation this target served."
          />
        }
        bar={
          <ControlsRow
            leading={
              <>
                {range}
                <DropdownButton size="sm">All clients</DropdownButton>
              </>
            }
            trailing={
              <SegmentedControl
                aria-label="View"
                defaultValue="operations"
                options={[
                  { value: 'operations', label: 'Operations' },
                  { value: 'clients', label: 'Clients' },
                ]}
              />
            }
          />
        }
      >
        <Grid columns={3} gap={4}>
          <Card variant="tray">{stand('stat', 'Requests')}</Card>
          <Card variant="tray">{stand('stat', 'Latency')}</Card>
          <Card variant="tray">{stand('stat', 'Errors')}</Card>
        </Grid>
        {section('Requests over time', <Card>{stand('chart', 'Chart')}</Card>)}
        {section('Operations', <Card>{stand('table', 'Table')}</Card>, 'All operations')}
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
