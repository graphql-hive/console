import { useEffect, useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner, CodeBlock } from '@graphql-hive/honeycomb-primitives';
import { BlockMessage } from '../../../components/blocks/block-message/block-message';
import { Block } from '../../../components/blocks/block/block';
import { CountSummary } from '../../../components/blocks/count-summary/count-summary';
import { StatGroup } from '../../../components/blocks/stat-group/stat-group';
import { VersionList } from '../../../components/blocks/version-list/version-list';
import { Bars } from '../../../components/data/bars/bars';
import { ToastProvider, useToast } from '../../../components/floating/toast/toast';
import { MarginNote } from '../../../components/layouts/margin-note/margin-note';
import { NotHere } from '../../../components/layouts/not-here/not-here';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageArticle } from '../../../components/layouts/page/page';
import { Stack } from '../../../components/layouts/stack/stack';
import { notHereText, toastLabels } from '../../../fixtures/labels';
import { projectOverview } from '../../../fixtures/project-overview';
import {
  targetClients,
  targetOverview,
  targetWeek,
  targetWeekNone,
  type TargetNote,
} from '../../../fixtures/target-overview';
import { versionRows } from '../../../fixtures/versions';
import { FixtureShell, type FixtureLink } from '../../fixture-shell';
import { targetOverviewStyles as styles } from './overview.css';

export const nav: NavPath = 'Screens/Target/Overview';

const states = [
  'default',
  'no schema',
  'no usage',
  'monolith',
  'loading',
  'couldn’t load',
  'not found',
  'legacy v1',
] as const;

type Values = {
  state: (typeof states)[number];
  /** With `no schema`: the target was created a moment ago, and the toast says so. */
  created?: boolean;
};

type Props = Values & {
  /** The target's name, for a target that has no schema yet. */
  target?: string;
  /** Where the links in the block heads and the notes go, by the link's wording. */
  linkTo?: (label: string) => FixtureLink | undefined;
  onOpenComposition?: () => void;
  onOpenProject?: () => void;
};

const text = targetOverview;

function Note({ note, linkTo }: { note: TargetNote; linkTo: Props['linkTo'] }): ReactElement {
  return (
    <MarginNote
      tone={note.tone}
      title={note.title}
      link={{ ...note.link, ...linkTo?.(String(note.link.children)) }}
    >
      {note.text}
      {note.rows ? (
        <ul className={styles.rows}>
          {note.rows.map(row => (
            <NoteRow key={row.name} wide={note.wide} {...row} />
          ))}
        </ul>
      ) : null}
      {note.code ? <code className={styles.endpoint}>{note.code}</code> : null}
    </MarginNote>
  );
}

function NoteRow({
  name,
  value,
  wide,
}: {
  name: string;
  value: string;
  wide?: boolean;
}): ReactElement {
  return (
    <li className={wide ? styles.wideRow : styles.row}>
      <span className={wide ? styles.when : styles.name}>{name}</span>
      <span className={wide ? styles.what : styles.value}>{value}</span>
    </li>
  );
}

export function Overview({
  state,
  created = false,
  target = 'staging',
  linkTo,
  onOpenComposition,
  onOpenProject,
}: Props): ReactElement {
  const toasts = useToast();
  const [retried, setRetried] = useState(false);
  const [copied, setCopied] = useState(false);
  const noSchema = state === 'no schema';
  const noUsage = noSchema || state === 'no usage';
  const loading = state === 'loading';
  const failed = state === 'couldn’t load' && !retried;
  const head = noSchema
    ? text.noSchema(target)
    : text.heads[state === 'no usage' ? 'no usage' : 'default'];
  const notes = text.notes[noSchema ? 'new' : state === 'monolith' ? 'monolith' : 'federation'];
  const link = (label: string) => ({ children: label, href: '#', ...linkTo?.(label) });
  const command = text.publish.command(target);

  // Figma's Target created frame: the toast the app shows as it lands here.
  useEffect(() => {
    if (noSchema && created) {
      toasts.add({
        tone: 'success',
        title: projectOverview.createTarget.created,
        description: projectOverview.createTarget.createdDescription(target),
      });
    }
    // Once, when the screen opens.
  }, []);

  if (state === 'not found') {
    // The API has no permission for seeing a target: one this member can't see isn't there.
    const missing = notHereText.target;
    return (
      <FixtureShell scope="project">
        {({ toolbar }) => (
          <PageArticle toolbar={toolbar}>
            <NotHere
              title={missing.title}
              lede={missing.lede}
              actions={missing.actions.map(label => ({ label, onClick: () => onOpenProject?.() }))}
            />
          </PageArticle>
        )}
      </FixtureShell>
    );
  }

  return (
    <FixtureShell scope="target" startOn={{ section: 'Overview' }}>
      {({ toolbar }) => (
        <PageArticle
          toolbar={toolbar}
          head={
            <>
              {failed ? (
                // Figma draws no failed load: the head is made from the data that didn't arrive.
                <PageHead
                  size="hero"
                  titleKind="name"
                  overline={head.overline}
                  title="production"
                />
              ) : (
                <PageHead
                  size="hero"
                  overline={head.overline}
                  highlight={head.highlight}
                  title={head.title}
                  lede={head.lede}
                  loading={loading}
                />
              )}
              {failed ? (
                <Banner
                  tone="danger"
                  action={{ label: text.retry, onClick: () => setRetried(true) }}
                >
                  {text.failed}
                </Banner>
              ) : null}
              {state === 'legacy v1' ? (
                <Banner
                  tone="warning"
                  action={{
                    label: projectOverview.legacy.action,
                    onClick: () => onOpenComposition?.(),
                  }}
                >
                  {projectOverview.legacy.text}
                </Banner>
              ) : null}
            </>
          }
          notes={
            loading || failed
              ? undefined
              : notes.map(note => <Note key={note.title} note={note} linkTo={linkTo} />)
          }
        >
          {noSchema ? (
            <CodeBlock
              fileName={text.publish.fileName}
              lines={[command]}
              copy={{
                label: copied ? text.publish.copied : text.publish.copy,
                onClick: () => {
                  void navigator.clipboard?.writeText(command);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                },
              }}
            />
          ) : null}
          {failed ? null : (
            <Stack gap={6}>
              <Block label={text.history.title} link={link(text.history.link)} loading={loading}>
                {noSchema ? (
                  <BlockMessage icon={false}>{text.history.none(target)}</BlockMessage>
                ) : (
                  <VersionList items={versionRows} />
                )}
              </Block>
              <Block
                label={text.clients.title}
                link={link(text.clients.link)}
                description={text.clients.description}
                loading={loading}
              >
                {noUsage ? (
                  <BlockMessage icon={false}>{text.clients.none}</BlockMessage>
                ) : (
                  <Bars items={targetClients} />
                )}
              </Block>
              <Block
                label={text.unused.title}
                link={link(text.unused.link)}
                filters={text.unused.window}
                loading={loading}
              >
                {noUsage ? (
                  <BlockMessage icon={false}>
                    {noSchema ? text.unused.none : text.unused.noUsage}
                  </BlockMessage>
                ) : (
                  <CountSummary
                    count={text.unused.count}
                    examples={text.unused.examples}
                    more={text.unused.more}
                  >
                    {text.unused.sentence}
                  </CountSummary>
                )}
              </Block>
              <Block label={text.week.title} loading={loading} skeleton="stat">
                <StatGroup
                  items={noUsage ? targetWeekNone : targetWeek}
                  note={
                    noUsage ? <BlockMessage icon={false}>{text.week.none}</BlockMessage> : undefined
                  }
                />
              </Block>
            </Stack>
          )}
        </PageArticle>
      )}
    </FixtureShell>
  );
}

export function TargetOverview(props: Props): ReactElement {
  return (
    <ToastProvider labels={toastLabels}>
      <Overview {...props} />
    </ToastProvider>
  );
}

/**
 * Figma's Screen / Target overview, on Page / Article: a headline made from the week, four blocks
 * and the margin notes. `no schema` is a target created a moment ago, with the publish command;
 * `created` adds the toast it lands with. `no usage` and `monolith` aren't drawn in Figma, and a
 * target this member can't see is `not found`: the API has no permission for seeing one.
 */
export const TargetOverviewScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
    created: { type: 'boolean', default: false },
  }),
  render: values => <TargetOverview key={`${values.state} ${values.created}`} {...values} />,
});
