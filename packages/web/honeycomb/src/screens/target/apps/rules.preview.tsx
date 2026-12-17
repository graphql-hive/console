import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner, ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import {
  AppRetireRule,
  type AppRetireRuleValue,
} from '../../../components/blocks/apps/app-retire-rule';
import { MarginNote } from '../../../components/layouts/margin-note/margin-note';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageArticle } from '../../../components/layouts/page/page';
import { appRulesText, appRulesValue } from '../../../fixtures/apps';
import { toastLabels } from '../../../fixtures/labels';
import { send, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import {
  AppRulesDocument,
  toAppRules,
  toAppRulesInput,
  UpdateAppRulesDocument,
} from '../../../fixtures/queries/apps';
import { FixtureShell, useScreenPlace } from '../../fixture-shell';

export const nav: NavPath = 'Screens/Target/Apps/Rules';

const states = ['default', 'view only', 'loading', 'couldn’t load'] as const;

type Props = { state: (typeof states)[number] };

const text = appRulesText;

const whole = (value: string, least: number) =>
  /^\d+$/.test(value.trim()) && Number(value) >= least;

function errorsOf(value: AppRetireRuleValue) {
  const share = Number(value.trafficShare);
  return {
    daysInactive: whole(value.daysInactive, 0) ? undefined : text.errors.days,
    daysSinceCreation: whole(value.daysSinceCreation, 0) ? undefined : text.errors.days,
    trafficShare:
      value.trafficShare.trim() === '' || Number.isNaN(share) || share < 0 || share > 100
        ? text.errors.share
        : undefined,
    trafficDays: whole(value.trafficDays, 1) ? undefined : text.errors.period,
  };
}

export function AppRules({ state }: Props): ReactElement {
  const toasts = useToast();
  const { organization, project, target, shell } = useScreenPlace('target');
  const selector = { organizationSlug: organization, projectSlug: project, targetSlug: target };
  const data = useAnswer(AppRulesDocument, selector)?.organizationBySlug?.projectBySlug
    ?.targetBySlug;
  const readOnly = state === 'view only' || data?.viewerCanModifySettings === false;
  const loading = state === 'loading';
  const [retried, setRetried] = useState(false);
  // A target nectar doesn't have shows as one that couldn't be loaded.
  const failed = (state === 'couldn’t load' && !retried) || (!data && !loading);
  const saved = toAppRules(data?.appDeploymentProtectionConfiguration) ?? appRulesValue;
  // What is typed belongs to the rules it started from, so a reset or another target drops it.
  const from = `${target} ${JSON.stringify(saved)}`;
  const [edited, setEdited] = useState<{ from: string; value: AppRetireRuleValue }>();
  const value = edited?.from === from ? edited.value : saved;
  const setValue = (next: AppRetireRuleValue) => setEdited({ from, value: next });

  const errors = errorsOf(value);
  // The numbers of a switched-off rule are hidden, so they can't hold a save back.
  const invalid = value.enabled && Object.values(errors).some(Boolean);
  const dirty = JSON.stringify(value) !== JSON.stringify(saved);

  return (
    <FixtureShell scope="target" {...shell} startOn={{ section: 'Apps', page: 'Rules' }}>
      {({ toolbar }) => (
        <PageArticle
          toolbar={toolbar}
          head={
            <>
              <PageHead
                titleKind="name"
                overline={text.overline}
                title={text.title}
                lede={text.ledeFor(target)}
              />
              {failed ? (
                <Banner
                  tone="danger"
                  action={{ label: text.retry, onClick: () => setRetried(true) }}
                >
                  {text.failed}
                </Banner>
              ) : null}
              {readOnly ? <Banner tone="info">{text.viewOnly}</Banner> : null}
            </>
          }
          notes={
            failed ? undefined : (
              <MarginNote
                tone="neutral"
                title={text.note.title}
                link={{ ...text.note.link, target: '_blank', rel: 'noreferrer' }}
              >
                {text.note.body}
              </MarginNote>
            )
          }
        >
          {failed ? null : (
            <AppRetireRule
              loading={loading}
              value={value}
              onValueChange={setValue}
              errors={dirty ? errors : undefined}
              readOnly={readOnly}
              save={{
                label: text.save,
                disabled: !dirty,
                status:
                  dirty && invalid
                    ? text.status.invalid
                    : dirty
                      ? text.status.unsaved
                      : text.status.saved,
                onClick: () => {
                  if (invalid) {
                    return;
                  }
                  const refused = send(UpdateAppRulesDocument, {
                    input: {
                      target: { bySelector: selector },
                      appDeploymentProtectionConfiguration: toAppRulesInput(value),
                    },
                  });
                  toasts.add(
                    refused
                      ? { tone: 'danger', title: refused }
                      : { tone: 'success', title: text.saved },
                  );
                },
              }}
              labels={text.rule}
            />
          )}
        </PageArticle>
      )}
    </FixtureShell>
  );
}

export function TargetAppRules(props: Props): ReactElement {
  return (
    <ToastProvider labels={toastLabels}>
      <AppRules {...props} />
    </ToastProvider>
  );
}

/**
 * Figma's Screen / App rules, on Page / Article, with the target's rules from nectar: when
 * `hive app:retire` lets a deployment on a target go. The switch, the logic and the four numbers
 * are sent together with Save, and change what each deployment's page answers. A viewer who can't
 * change the target's settings sees them read-only.
 */
export const AppRulesScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: states, default: 'default' },
    ...sessionControls,
  }),
  render: ({ state, ...session }) => (
    <Session {...session}>
      <TargetAppRules key={state} state={state} />
    </Session>
  ),
});
