import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner, Button, Card, ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import { BlockMessage } from '../../../components/blocks/block-message/block-message';
import { Block } from '../../../components/blocks/block/block';
import { StatGroup } from '../../../components/blocks/stat-group/stat-group';
import { PolicyTable } from '../../../components/forms/policy-table/policy-table';
import { ControlsRow } from '../../../components/layouts/controls-row/controls-row';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { toastLabels } from '../../../fixtures/labels';
import { send, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import {
  policyPage,
  policySeverities,
  policyTableLabels,
  projectPolicyPage,
  projectPolicyRules,
  type PolicyValues,
} from '../../../fixtures/policy';
import { projectOverview } from '../../../fixtures/project-overview';
import {
  ProjectPolicyDocument,
  toProjectPolicy,
  toProjectPolicyInput,
  UpdateProjectPolicyDocument,
} from '../../../fixtures/queries/policy';
import { FixtureShell, useScreenPlace } from '../../fixture-shell';
import { policyPreviewStyles as styles } from '../../organization/policy/policy.preview.css';

export const nav: NavPath = 'Screens/Project/Policy';

const states = [
  'default',
  'overriding',
  'overrides not allowed',
  'view only',
  'legacy v1',
  'loading',
  'couldn’t load',
] as const;

type State = (typeof states)[number];

const text = projectPolicyPage;

// Nectar's policy, with Figma's overriding frame: the first rule still inherited, as a warning.
const startValues = (state: State, asked: PolicyValues): PolicyValues => {
  const first = Object.keys(asked).find(
    key => key.endsWith('.state') && asked[key] === 'inherited',
  );
  const rule = first?.slice(0, -'.state'.length);
  return {
    ...asked,
    ...(state === 'overriding' && rule
      ? { [`${rule}.state`]: 'overridden', [`${rule}.severity`]: 'warning' }
      : {}),
  };
};

const settings = (values: PolicyValues) =>
  JSON.stringify(Object.entries(values).filter(([key]) => !key.endsWith('.open')));

function Policy({ state }: { state: State }): ReactElement {
  const { organization, project, shell } = useScreenPlace('project');
  const policy = toProjectPolicy(
    useAnswer(ProjectPolicyDocument, { organizationSlug: organization, projectSlug: project }),
  );
  const asked = `${organization} ${project} ${settings(policy.values)}`;
  const [values, setValues] = useState(() => startValues(state, policy.values));
  // Figma's overriding frame is one change away from what is saved.
  const [saved, setSaved] = useState(() => settings(policy.values));
  const [from, setFrom] = useState(asked);
  // Another project, a reset or a policy saved elsewhere: start again from nectar's answer.
  if (from !== asked) {
    setFrom(asked);
    if (settings(policy.values) !== saved) {
      setValues(startValues(state, policy.values));
      setSaved(settings(policy.values));
    }
  }
  const [retried, setRetried] = useState(false);
  const toasts = useToast();
  const set = (key: string, value: unknown) => setValues(all => ({ ...all, [key]: value }));
  const viewOnly = state === 'view only' || policy.viewOnly;
  const locked = state === 'overrides not allowed' || policy.locked;
  const inheritedSeverity = policy.severities;

  const { inherited, own } = projectPolicyRules(values, set, policy);
  const on = locked
    ? inherited
    : [
        ...inherited.filter(rule => rule.state === 'inherited' || rule.severity !== 'off'),
        ...own.filter(rule => rule.state === 'on'),
      ];
  const severityOf = (rule: (typeof on)[number]) =>
    rule.state === 'inherited' ? inheritedSeverity[rule.id] : rule.severity;
  const dirty = settings(values) !== saved;
  const table = {
    severities: policySeverities,
    viewOnly: viewOnly || locked,
    onEnabledChange: (id: string, enabled: boolean) => set(`${id}.state`, enabled ? 'on' : 'off'),
    onSeverityChange: (id: string, severity: string) => set(`${id}.severity`, severity),
    onOptionsOpenChange: (id: string, open: boolean) => set(`${id}.open`, open),
    onOverride: (id: string) => {
      set(`${id}.state`, 'overridden');
      set(`${id}.severity`, inheritedSeverity[id]);
    },
    onUseInherited: (id: string) => set(`${id}.state`, 'inherited'),
    labels: policyTableLabels,
  } as const;

  const head = (
    <PageHead
      titleKind="name"
      overline={text.overline}
      title={text.title}
      lede={text.ledeFor(project)}
      loading={state === 'loading'}
    />
  );
  const notice = viewOnly ? (
    <Banner tone="info">{text.viewOnly}</Banner>
  ) : locked ? (
    <Banner tone="info">{text.lockedBy(organization)}</Banner>
  ) : state === 'legacy v1' ? (
    <Banner tone="warning" action={{ label: projectOverview.legacy.action, onClick: () => {} }}>
      {projectOverview.legacy.text}
    </Banner>
  ) : null;

  return (
    <FixtureShell scope="project" {...shell} startOn={{ section: 'Policy' }}>
      {({ toolbar }) =>
        // A project nectar doesn't have shows as one that couldn't be loaded.
        state === 'loading' || !policy.found || (state === 'couldn’t load' && !retried) ? (
          // Figma draws neither state for Policy: stand-ins, as on the organization's page.
          <PageWide toolbar={toolbar} head={head}>
            {state === 'loading' ? (
              <div className={styles.blocks}>
                <Block label={text.inherited} loading />
                <Block label={text.own} loading />
              </div>
            ) : (
              <Card variant="open">
                <BlockMessage
                  kind="error"
                  action={{ label: policyPage.retry, onClick: () => setRetried(true) }}
                >
                  {policyPage.error}
                </BlockMessage>
              </Card>
            )}
          </PageWide>
        ) : (
          <PageWide
            toolbar={toolbar}
            head={
              <>
                {head}
                {notice}
              </>
            }
            bar={
              viewOnly || locked ? undefined : (
                <ControlsRow
                  trailing={
                    <>
                      <span className={styles.status} role="status">
                        {dirty ? policyPage.unsaved : policyPage.saved}
                      </span>
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={!dirty}
                        onClick={() => {
                          const refused = send(UpdateProjectPolicyDocument, {
                            selector: { organizationSlug: organization, projectSlug: project },
                            policy: toProjectPolicyInput(values, policy.given),
                          });
                          if (!refused) {
                            setSaved(settings(values));
                          }
                          toasts.add(
                            refused
                              ? { tone: 'danger', title: refused }
                              : { tone: 'success', title: policyPage.savedToast },
                          );
                        }}
                      >
                        {policyPage.save}
                      </Button>
                    </>
                  }
                />
              )
            }
          >
            <Block variant="tray" showHead={false} label={policyPage.atAGlance}>
              <StatGroup
                items={policyPage.stats(
                  on.length,
                  on.filter(rule => severityOf(rule) === 'error').length,
                  on.filter(rule => severityOf(rule) === 'warning').length,
                )}
              />
            </Block>
            <div className={styles.blocks}>
              <Block label={text.inheritedFrom(organization)} count={inherited.length}>
                <PolicyTable {...table} columns="inherited" rules={inherited} />
              </Block>
              {locked ? null : (
                <>
                  <Block
                    variant="panel"
                    label={text.own}
                    count={own.filter(rule => rule.state === 'on').length}
                  >
                    <PolicyTable
                      {...table}
                      columns="checkbox"
                      rules={own.filter(rule => rule.state === 'on')}
                    />
                  </Block>
                  <Block
                    label={text.available}
                    count={own.filter(rule => rule.state !== 'on').length}
                  >
                    <PolicyTable
                      {...table}
                      columns="checkbox"
                      rules={own.filter(rule => rule.state !== 'on')}
                    />
                  </Block>
                </>
              )}
            </div>
          </PageWide>
        )
      }
    </FixtureShell>
  );
}

function ProjectPolicy(props: Parameters<typeof Policy>[0]): ReactElement {
  return (
    <ToastProvider labels={toastLabels}>
      <Policy {...props} />
    </ToastProvider>
  );
}

/**
 * Figma's four Screen / Project policy components as one screen, on Page / Wide, with the
 * project's policy and its organization's from nectar. Override gives a rule from the organization
 * this project's own severity, and Save comes alive once something changed and sends the policy.
 */
export const ProjectPolicyScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
    ...sessionControls,
  }),
  render: ({ state, ...session }) => (
    <Session {...session}>
      <ProjectPolicy key={state} state={state} />
    </Session>
  ),
});
