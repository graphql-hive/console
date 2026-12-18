import { useRef, useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  Banner,
  Card,
  SettingRow,
  ToastProvider,
  useToast,
} from '@graphql-hive/honeycomb-primitives';
import { BlockMessage } from '../../../components/blocks/block-message/block-message';
import { Block } from '../../../components/blocks/block/block';
import { StatGroup } from '../../../components/blocks/stat-group/stat-group';
import { PolicyTable } from '../../../components/forms/policy-table/policy-table';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { toastLabels } from '../../../fixtures/labels';
import { send, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import {
  namingConventionErrors,
  organizationPolicyAvailable,
  organizationPolicyRules,
  policyDefaults,
  policyPage,
  policySeverities,
  policyTableLabels,
  type PolicyValues,
} from '../../../fixtures/policy';
import {
  OrganizationPolicyDocument,
  toOfferedRules,
  toPolicyInput,
  toPolicyValues,
  UpdateOrganizationPolicyDocument,
} from '../../../fixtures/queries/policy';
import { FixtureShell, useScreenOrganization } from '../../fixture-shell';
import { policyPreviewStyles as styles } from './policy.preview.css';

export const nav: NavPath = 'Screens/Organization/Policy';

const states = [
  'default',
  'options open',
  'view only',
  'naming convention',
  'naming convention error',
  'loading',
  'couldn’t load',
] as const;

type State = (typeof states)[number];

const validNaming =
  '{\n  "types": "PascalCase",\n  "FieldDefinition": "camelCase",\n  "EnumValueDefinition": "UPPER_CASE"\n}';

// Nectar's policy, with the rows a state opens and the naming convention it draws.
const startValues = (state: State, asked: PolicyValues): PolicyValues => ({
  ...asked,
  'require-description.open': state === 'options open',
  'naming-convention.open': state.startsWith('naming convention'),
  ...(state.startsWith('naming convention')
    ? {
        'naming-convention.state': 'on',
        'naming-convention.json':
          state === 'naming convention error'
            ? policyDefaults['naming-convention.json']
            : validNaming,
      }
    : {}),
});

// What is saved: everything but which rows have their options open.
const settings = (values: PolicyValues) =>
  JSON.stringify(Object.entries(values).filter(([key]) => !key.endsWith('.open')));

function Policy({ state }: { state: State }): ReactElement {
  const { organization, shell } = useScreenOrganization();
  const data = useAnswer(OrganizationPolicyDocument, { organizationSlug: organization });
  const start = startValues(state, toPolicyValues(data));
  const asked = `${organization} ${settings(start)}`;
  const [values, setValues] = useState(start);
  const [saved, setSaved] = useState(() => settings(start));
  const latest = useRef(values);
  const [savedRule, setSavedRule] = useState({ id: '', at: 0 });
  const [from, setFrom] = useState(asked);
  // Another organization, a reset or a policy saved elsewhere: start again from nectar's answer.
  if (from !== asked) {
    setFrom(asked);
    if (settings(start) !== saved) {
      setValues(start);
      latest.current = start;
      setSaved(settings(start));
    }
  }
  const [retried, setRetried] = useState(false);
  const toasts = useToast();
  // Every change is saved as it is made. A naming convention with errors waits until it is fixed.
  const set = (key: string, value: unknown) => {
    const next = { ...latest.current, [key]: value };
    latest.current = next;
    setValues(next);
    if (
      key.endsWith('.open') ||
      namingConventionErrors(String(next['naming-convention.json'])) > 0
    ) {
      return;
    }
    const refused = send(UpdateOrganizationPolicyDocument, {
      selector: { organizationSlug: organization },
      policy: toPolicyInput(next),
      allowOverrides: next['projects-override'] === true,
    });
    if (refused) {
      toasts.add({ tone: 'danger', title: refused });
    } else {
      setSaved(settings(next));
      setSavedRule(last => ({ id: key.split('.')[0], at: last.at + 1 }));
    }
  };
  const viewOnly =
    state === 'view only' || data?.organizationBySlug?.viewerCanModifySchemaPolicy === false;

  const rules = [
    ...organizationPolicyRules(values, set),
    ...organizationPolicyAvailable(values, toOfferedRules(data)),
  ];
  const on = rules.filter(rule => rule.state === 'on');
  const table = {
    columns: 'checkbox',
    severities: policySeverities,
    saved: savedRule,
    viewOnly,
    onEnabledChange: (id: string, enabled: boolean) => set(`${id}.state`, enabled ? 'on' : 'off'),
    onSeverityChange: (id: string, severity: string) => set(`${id}.severity`, severity),
    onOptionsOpenChange: (id: string, open: boolean) => set(`${id}.open`, open),
    labels: policyTableLabels,
  } as const;

  const head = (
    <PageHead
      titleKind="name"
      overline={policyPage.overline}
      title={policyPage.title}
      lede={policyPage.lede}
      loading={state === 'loading'}
    />
  );

  return (
    <FixtureShell scope="organization" {...shell} startOn={{ section: 'Policy' }}>
      {({ toolbar }) =>
        state === 'loading' || (state === 'couldn’t load' && !retried) ? (
          // Figma draws neither state for Policy: stand-ins.
          <PageWide toolbar={toolbar} head={head}>
            {state === 'loading' ? (
              <div className={styles.blocks}>
                <Block label={policyPage.on} loading />
                <Block label={policyPage.available} loading />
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
              viewOnly ? (
                <>
                  {head}
                  <Banner tone="info">{policyPage.viewOnly}</Banner>
                </>
              ) : (
                head
              )
            }
          >
            <Block variant="tray" showHead={false} label={policyPage.atAGlance}>
              <StatGroup
                items={policyPage.stats(
                  on.length,
                  on.filter(rule => rule.severity === 'error').length,
                  on.filter(rule => rule.severity === 'warning').length,
                )}
              />
            </Block>
            <SettingRow
              title={policyPage.override.title}
              description={policyPage.override.description}
              checked={values['projects-override'] === true}
              onCheckedChange={checked => set('projects-override', checked)}
              disabled={viewOnly}
              saved={{
                label: policyTableLabels.saved,
                at: savedRule.id === 'projects-override' ? savedRule.at : 0,
              }}
            />
            <div className={styles.blocks}>
              <Block variant="panel" label={policyPage.on} count={on.length}>
                <PolicyTable {...table} rules={on} />
              </Block>
              <Block label={policyPage.available} count={rules.length - on.length}>
                <PolicyTable {...table} rules={rules.filter(rule => rule.state !== 'on')} />
              </Block>
            </div>
          </PageWide>
        )
      }
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Policy, on Page / Wide, with the organization's policy and the API's rules from
 * nectar. Turning a rule on moves it to the On block. Every change is sent to nectar as it is made,
 * except while the naming convention has errors.
 */
export const PolicyScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
    ...sessionControls,
  }),
  render: ({ state, ...session }) => (
    <Session {...session}>
      <ToastProvider labels={toastLabels}>
        <Policy key={state} state={state} />
      </ToastProvider>
    </Session>
  ),
});
