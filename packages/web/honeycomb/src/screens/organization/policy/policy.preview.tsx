import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner, Button, Card, SettingRow } from '@graphql-hive/honeycomb-primitives';
import { BlockMessage } from '../../../components/blocks/block-message/block-message';
import { Block } from '../../../components/blocks/block/block';
import { ToastProvider, useToast } from '../../../components/floating/toast/toast';
import { PolicyTable } from '../../../components/forms/policy-table/policy-table';
import { ControlsRow } from '../../../components/layouts/controls-row/controls-row';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { toastLabels } from '../../../fixtures/labels';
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
import { FixtureShell } from '../../fixture-shell';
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

const startValues = (state: State): PolicyValues => ({
  ...policyDefaults,
  // Figma's page has three rules that fail a check and one that warns.
  'require-deprecation-date.severity': 'error',
  'require-description.open': state === 'options open',
  'naming-convention.open': state.startsWith('naming convention'),
  'naming-convention.json':
    state === 'naming convention error' ? policyDefaults['naming-convention.json'] : validNaming,
  'projects-override': true,
});

// What Save compares: everything but which rows have their options open.
const settings = (values: PolicyValues) =>
  JSON.stringify(Object.entries(values).filter(([key]) => !key.endsWith('.open')));

export function Policy({ state }: { state: State }): ReactElement {
  const [values, setValues] = useState(() => startValues(state));
  const [saved, setSaved] = useState(() => settings(startValues(state)));
  const [retried, setRetried] = useState(false);
  const toasts = useToast();
  const set = (key: string, value: unknown) => setValues(all => ({ ...all, [key]: value }));
  const viewOnly = state === 'view only';

  const rules = [...organizationPolicyRules(values, set), ...organizationPolicyAvailable(values)];
  const on = rules.filter(rule => rule.state === 'on');
  const errors = namingConventionErrors(String(values['naming-convention.json']));
  const dirty = settings(values) !== saved;
  const table = {
    columns: 'checkbox',
    severities: policySeverities,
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
    <FixtureShell scope="organization" startOn={{ section: 'Policy' }}>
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
            bar={
              <ControlsRow
                leading={
                  <span className={styles.summary}>
                    {policyPage.summary(
                      on.length,
                      on.filter(rule => rule.severity === 'error').length,
                      on.filter(rule => rule.severity === 'warning').length,
                    )}
                  </span>
                }
                trailing={
                  viewOnly ? undefined : (
                    <>
                      <span className={styles.status} role="status">
                        {errors > 0
                          ? policyPage.fix(errors)
                          : dirty
                            ? policyPage.unsaved
                            : policyPage.saved}
                      </span>
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={errors > 0 || !dirty}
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
            <SettingRow
              title={policyPage.override.title}
              description={policyPage.override.description}
              checked={values['projects-override'] === true}
              onCheckedChange={checked => set('projects-override', checked)}
              disabled={viewOnly}
            />
            <div className={styles.blocks}>
              <Block label={policyPage.on} count={on.length}>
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
 * Figma's Screen / Policy, on Page / Wide. Turning a rule on moves it to the On block, and Save
 * comes alive once something changed and the naming convention has no errors.
 */
export const PolicyScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
  }),
  render: values => (
    <ToastProvider labels={toastLabels}>
      <Policy key={values.state} state={values.state} />
    </ToastProvider>
  ),
});
