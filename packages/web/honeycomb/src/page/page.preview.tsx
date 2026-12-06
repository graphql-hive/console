import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { closeLabel } from '../fixtures/labels';
import { MarginNote } from '../margin-note/margin-note';
import { PageHead } from '../page-head/page-head';
import { FixtureShell } from '../screens/fixture-shell';
import { Text } from '../text/text';
import { PageArticle, PageRail, PageWide } from './page';
import { foundationsStyles } from '../foundations/foundations.css';
import { pagePreviewStyles } from './page.preview.css';

export const nav: NavPath = 'Layout/Page';

const block = (size: keyof typeof pagePreviewStyles.block, name: string): ReactElement => (
  <div className={`${foundationsStyles.placeholder} ${pagePreviewStyles.block[size]}`}>{name}</div>
);

const head = (overline: string, title: string): ReactElement => (
  <PageHead titleKind="name" overline={overline} title={title} />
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
    <div className={pagePreviewStyles.frame}>
      <PageArticle
        head={head('Account', 'Profile settings')}
        close={{ label: closeLabel, onClick: () => setClosed(closed + 1) }}
      >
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
