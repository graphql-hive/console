import { useEffect, useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  Banner,
  CodeBlock,
  ToastProvider,
  useCopied,
  useToast,
} from '@graphql-hive/honeycomb-primitives';
import { BlockMessage } from '../../../components/blocks/block-message/block-message';
import { Block } from '../../../components/blocks/block/block';
import { CountSummary } from '../../../components/blocks/count-summary/count-summary';
import { StatGroup } from '../../../components/blocks/stat-group/stat-group';
import { VersionList } from '../../../components/blocks/version-list/version-list';
import { Bars } from '../../../components/data/bars/bars';
import { MarginNote } from '../../../components/layouts/margin-note/margin-note';
import { NotHere } from '../../../components/layouts/not-here/not-here';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageArticle } from '../../../components/layouts/page/page';
import { Stack } from '../../../components/layouts/stack/stack';
import { notHereText, toastLabels } from '../../../fixtures/labels';
import { nectar, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import { projectOverview } from '../../../fixtures/project-overview';
import { toClientShares } from '../../../fixtures/queries/dashboard';
import { lastWeek, weekBefore } from '../../../fixtures/queries/format';
import {
  TargetOverviewDocument,
  TargetPreviousWeekDocument,
  toTargetWeek,
  toTargetWeekWords,
  toUnusedFields,
  toVersionRows,
} from '../../../fixtures/queries/target-overview';
import {
  targetHeadFor,
  targetNotesFor,
  targetOverview,
  targetWeekNone,
  type TargetNote,
} from '../../../fixtures/target-overview';
import { FixtureShell, useScreenPlace, type FixtureLink } from '../../fixture-shell';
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
  /** The target to show, when a router's address names it. Otherwise the shell's. */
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

const month = 30 * 24 * 3_600_000;

export function Overview({
  state,
  created = false,
  target: named,
  linkTo,
  onOpenComposition,
  onOpenProject,
}: Props): ReactElement {
  const toasts = useToast();
  const place = useScreenPlace('target');
  const target = named ?? place.target;
  const reference = {
    bySelector: {
      organizationSlug: place.organization,
      projectSlug: place.project,
      targetSlug: target,
    },
  };
  const now = nectar.now;
  const asked = useAnswer(TargetOverviewDocument, {
    target: reference,
    week: lastWeek(now),
    month: { from: new Date(now.getTime() - month).toISOString(), to: now.toISOString() },
  });
  const before = useAnswer(TargetPreviousWeekDocument, {
    target: reference,
    before: weekBefore(now),
  });
  const live = asked?.target;
  const [retried, setRetried] = useState(false);
  const [copied, markCopied] = useCopied(1500);
  const noSchema = state === 'no schema' || live?.hasSchema === false;
  const noUsage = noSchema || state === 'no usage' || live?.operationsStats.totalRequests === 0;
  const monolith = state === 'monolith' || live?.project.type === 'SINGLE';
  const loading = state === 'loading';
  const failed = state === 'couldn’t load' && !retried;
  const words = toTargetWeekWords(live, now);
  const versions = toVersionRows(live, place.organization, now);
  const unused = toUnusedFields(live);
  const head = noSchema ? text.noSchema(target) : targetHeadFor(words, !noUsage);
  const notes =
    noSchema || !live
      ? text.notes.new
      : targetNotesFor({
          monolith,
          contracts: live.contracts.edges.map(edge => edge.node.contractName),
          cdnUrl: live.cdnUrl,
          published: versions.map(row => ({
            when: String(row.meta)
              .split(' · ')[0]!
              .replace(/^Today /, ''),
            version: row.version,
          })),
        });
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

  // Also a target nectar doesn't have, as when the shell is in another organization.
  if (state === 'not found' || (asked !== undefined && !live)) {
    // The API has no permission for seeing a target: one this member can't see isn't there.
    const missing = notHereText.target;
    return (
      <FixtureShell scope="project" {...place.shell}>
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
    <FixtureShell scope="target" {...place.shell} startOn={{ section: 'Overview' }}>
      {({ toolbar }) => (
        <PageArticle
          toolbar={toolbar}
          head={
            <>
              {failed ? (
                // Figma draws no failed load: the head is made from the data that didn't arrive.
                <PageHead size="hero" titleKind="name" overline={head.overline} title={target} />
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
                  markCopied(true);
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
                  <VersionList items={versions} />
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
                  <Bars items={toClientShares(asked).items} />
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
                    count={String(unused.length)}
                    examples={unused.slice(0, 3)}
                    more={unused.length > 3 ? `+${unused.length - 3} more` : undefined}
                  >
                    {text.unused.sentence}
                  </CountSummary>
                )}
              </Block>
              <Block label={text.week.title} loading={loading} skeleton="stat">
                <StatGroup
                  items={noUsage ? targetWeekNone : toTargetWeek(live, before)}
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
 * and the margin notes, all from what nectar answers for the target the shell is in. `no schema`
 * is a target created a moment ago, with the publish command; `created` adds the toast it lands
 * with. `no schema`, `no usage` and `monolith` force what a target of that kind shows by itself
 * (inventory is a real Monolith), and a target this member can't see is `not found`: the API has no
 * permission for seeing one.
 */
export const TargetOverviewScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
    created: { type: 'boolean', default: false },
    ...sessionControls,
  }),
  render: ({ state, created, ...session }) => (
    <Session {...session}>
      <TargetOverview key={`${state} ${created}`} state={state} created={created} />
    </Session>
  ),
});
