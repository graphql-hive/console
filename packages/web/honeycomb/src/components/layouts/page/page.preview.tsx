import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Text } from '@graphql-hive/honeycomb-primitives';
import { user } from '../../../fixtures/account';
import { closeLabel, entryBrand, pageFocusLabels, pageFocusText } from '../../../fixtures/labels';
import { FixtureShell } from '../../../screens/fixture-shell';
import { MarginNote } from '../margin-note/margin-note';
import { PageHead } from '../page-head/page-head';
import { PageArticle, PageEntry, PageFocus, PageFull, PageRail, PageWide } from './page';
import { foundationsStyles } from '../../../foundations/foundations.css';
import { pagePreviewStyles } from './page.preview.css';

export const nav: NavPath = 'Layouts/Page';

const block = (size: keyof typeof pagePreviewStyles.block, name: string): ReactElement => (
  <div className={`${foundationsStyles.placeholder} ${pagePreviewStyles.block[size]}`}>{name}</div>
);

const head = (overline: string, title: string): ReactElement => (
  <PageHead titleKind="name" overline={overline} title={title} />
);

export const Wide = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    head: { type: 'boolean', default: true },
    bar: { type: 'boolean', default: true },
  }),
  render: values => (
    <FixtureShell scope="target">
      {({ toolbar }) => (
        <PageWide
          toolbar={toolbar}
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
  layout: 'fullscreen',
  controls: defineControls({
    notes: { type: 'boolean', default: true },
  }),
  render: values => (
    <FixtureShell scope="project">
      {({ toolbar }) => (
        <PageArticle
          toolbar={toolbar}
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

export const ArticleWithoutSidebar = createPreview({
  layout: 'fullscreen',
  render: () => <Closable />,
});

export const Rail = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    bar: { type: 'boolean', default: true },
  }),
  render: values => (
    <FixtureShell scope="target">
      {({ toolbar }) => (
        <PageRail
          toolbar={toolbar}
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

export const Full = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    bar: { type: 'boolean', default: true },
  }),
  render: values => (
    <FixtureShell scope="target">
      {({ toolbar }) => (
        <PageFull toolbar={toolbar} bar={values.bar ? block('fullBar', 'Bar') : undefined}>
          {block('pane', 'Pane')}
          {block('pane', 'Pane')}
        </PageFull>
      )}
    </FixtureShell>
  ),
});

function Focused({ back, account }: { back: boolean; account: boolean }): ReactElement {
  const [signedOut, setSignedOut] = useState(0);
  return (
    <div className={pagePreviewStyles.frame}>
      <PageFocus
        labels={pageFocusLabels}
        back={back ? { label: pageFocusText.back, href: '#' } : undefined}
        account={
          account
            ? {
                email: user.email,
                signOut: {
                  label: pageFocusText.signOut,
                  onClick: () => setSignedOut(signedOut + 1),
                },
              }
            : undefined
        }
      >
        {block('task', 'Content · 480')}
        <Text tone="secondary">Signed out {signedOut} times.</Text>
      </PageFocus>
    </div>
  );
}

export const Focus = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    back: { type: 'boolean', default: false },
    account: { type: 'boolean', default: true },
  }),
  render: values => <Focused back={values.back} account={values.account} />,
});

export const EntryBrand = createPreview({
  layout: 'fullscreen',
  render: () => (
    <div className={pagePreviewStyles.frame}>
      <PageEntry chrome="brand" brand={entryBrand}>
        {block('task', 'Content · 400')}
      </PageEntry>
    </div>
  ),
});

export const EntryHeader = createPreview({
  layout: 'fullscreen',
  render: () => (
    <FixtureShell
      scope="organization"
      entry={header => (
        <PageEntry chrome="header" header={header}>
          {block('task', 'Content · 400')}
        </PageEntry>
      )}
    />
  ),
});
