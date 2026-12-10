import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner, Button, Card } from '@graphql-hive/honeycomb-primitives';
import { BlockMessage } from '../../../components/blocks/block-message/block-message';
import { Block } from '../../../components/blocks/block/block';
import { ToastProvider, useToast } from '../../../components/floating/toast/toast';
import { PolicyTable } from '../../../components/forms/policy-table/policy-table';
import { ControlsRow } from '../../../components/layouts/controls-row/controls-row';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { toastLabels } from '../../../fixtures/labels';
import {
  inheritedSeverity,
  policyPage,
  policySeverities,
  policyTableLabels,
  projectPolicyDefaults,
  projectPolicyPage,
  projectPolicyRules,
  type PolicyValues,
} from '../../../fixtures/policy';
import { projectOverview } from '../../../fixtures/project-overview';
import { FixtureShell } from '../../fixture-shell';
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

const startValues = (state: State): PolicyValues => ({
  ...projectPolicyDefaults,
  ...(state === 'overriding'
    ? { 'no-unreachable-types.state': 'overridden', 'no-unreachable-types.severity': 'warning' }
    : {}),
});

const settings = (values: PolicyValues) =>
  JSON.stringify(Object.entries(values).filter(([key]) => !key.endsWith('.open')));

export function Policy({
  state,
  onOpenComposition,
}: {
  state: State;
  onOpenComposition?: () => void;
}): ReactElement {
  const [values, setValues] = useState(() => startValues(state));
  // Figma's overriding frame is one change away from what is saved.
  const [saved, setSaved] = useState(() => settings(projectPolicyDefaults));
  const [retried, setRetried] = useState(false);
  const toasts = useToast();
  const set = (key: string, value: unknown) => setValues(all => ({ ...all, [key]: value }));
  const viewOnly = state === 'view only';
  const locked = state === 'overrides not allowed';

  const { inherited, own } = projectPolicyRules(values, set);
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
      lede={text.lede}
      loading={state === 'loading'}
    />
  );
  const notice = viewOnly ? (
    <Banner tone="info">{text.viewOnly}</Banner>
  ) : locked ? (
    <Banner tone="info">{text.locked}</Banner>
  ) : state === 'legacy v1' ? (
    <Banner
      tone="warning"
      action={{ label: projectOverview.legacy.action, onClick: () => onOpenComposition?.() }}
    >
      {projectOverview.legacy.text}
    </Banner>
  ) : null;

  return (
    <FixtureShell scope="project" startOn={{ section: 'Policy' }}>
      {({ toolbar }) =>
        state === 'loading' || (state === 'couldn’t load' && !retried) ? (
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
              <ControlsRow
                leading={
                  <span className={styles.summary}>
                    {policyPage.summary(
                      on.length,
                      on.filter(rule => severityOf(rule) === 'error').length,
                      on.filter(rule => severityOf(rule) === 'warning').length,
                    )}
                  </span>
                }
                trailing={
                  viewOnly || locked ? undefined : (
                    <>
                      <span className={styles.status} role="status">
                        {dirty ? policyPage.unsaved : policyPage.saved}
                      </span>
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={!dirty}
                        onClick={() => {
                          setSaved(settings(values));
                          toasts.add({ tone: 'success', title: policyPage.savedToast });
                        }}
                      >
                        {policyPage.save}
                      </Button>
                    </>
                  )
                }
              />
            }
          >
            <div className={styles.blocks}>
              <Block label={text.inherited} count={inherited.length}>
                <PolicyTable {...table} columns="inherited" rules={inherited} />
              </Block>
              {locked ? null : (
                <>
                  <Block label={text.own} count={own.filter(rule => rule.state === 'on').length}>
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

export function ProjectPolicy(props: Parameters<typeof Policy>[0]): ReactElement {
  return (
    <ToastProvider labels={toastLabels}>
      <Policy {...props} />
    </ToastProvider>
  );
}

/**
 * Figma's four Screen / Project policy components as one screen, on Page / Wide. Override gives a
 * rule from the organization this project's own severity, and Save comes alive once something
 * changed.
 */
export const ProjectPolicyScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
  }),
  render: values => <ProjectPolicy key={values.state} state={values.state} />,
});
