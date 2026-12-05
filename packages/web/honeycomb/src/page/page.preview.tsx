import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { MarginNote } from '../margin-note/margin-note';
import { FixtureShell } from '../screens/fixture-shell';
import { Stack } from '../stack/stack';
import { Text } from '../text/text';
import { PageArticle, PageRail, PageWide } from './page';
import * as foundations from '../foundations/foundations.css';
import * as styles from './page.preview.css';

export const nav: NavPath = 'Layout/Page';

const block = (size: keyof typeof styles.block, name: string): ReactElement => (
  <div className={`${foundations.placeholder} ${styles.block[size]}`}>{name}</div>
);

// Stands in for the Page head until it is built.
const head = (overline: string, title: string): ReactElement => (
  <Stack gap={1}>
    <Text variant="overline" tone="tertiary">
      {overline}
    </Text>
    <Text variant="title" render={<h1 />}>
      {title}
    </Text>
  </Stack>
);

export const Wide = createPreview({
  controls: defineControls({
    head: { type: 'boolean', default: true },
    bar: { type: 'boolean', default: true },
  }),
  render: values => (
    <FixtureShell scope="target">
      {chrome => (
        <PageWide
          {...chrome}
          head={values.head ? head('Target', 'Insights') : undefined}
          bar={values.bar ? block('bar', 'Bar') : undefined}
        >
          {block('short', 'Block')}
          {block('tall', 'Block')}
          {block('tall', 'Block')}
        </PageWide>
      )}
    </FixtureShell>
  ),
});

export const Article = createPreview({
  controls: defineControls({
    notes: { type: 'boolean', default: true },
  }),
  render: values => (
    <FixtureShell scope="project">
      {chrome => (
        <PageArticle
          {...chrome}
          head={head('Project', 'Overview')}
          notes={
            values.notes ? (
              <>
                <MarginNote
                  title="What's a project?"
                  link={{ href: '#', children: 'Read the docs' }}
                >
                  A project holds one GraphQL API and the targets it is published to.
                </MarginNote>
                <MarginNote tone="neutral" title="Recently">
                  Three schema versions were published this week.
                </MarginNote>
              </>
            ) : undefined
          }
        >
          {block('short', 'Block')}
          {block('tall', 'Block')}
          {block('tall', 'Block')}
        </PageArticle>
      )}
    </FixtureShell>
  ),
});

function Closable(): ReactElement {
  const [closed, setClosed] = useState(0);
  return (
    <div className={styles.frame}>
      <PageArticle head={head('Account', 'Profile settings')} onClose={() => setClosed(closed + 1)}>
        <Text tone="secondary">Closed {closed} times. Click Close or press Escape.</Text>
        {block('tall', 'Block')}
        {block('tall', 'Block')}
      </PageArticle>
    </div>
  );
}

export const ArticleWithoutSidebar = createPreview(() => <Closable />);

export const Rail = createPreview({
  controls: defineControls({
    bar: { type: 'boolean', default: true },
  }),
  render: values => (
    <FixtureShell scope="target">
      {chrome => (
        <PageRail
          {...chrome}
          bar={values.bar ? block('bar', 'Bar') : undefined}
          rail={block('rail', 'Rail')}
        >
          {block('short', 'Block')}
          {block('tall', 'Block')}
          {block('tall', 'Block')}
        </PageRail>
      )}
    </FixtureShell>
  ),
});
