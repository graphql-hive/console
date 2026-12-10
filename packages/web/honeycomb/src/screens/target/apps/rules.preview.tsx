import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner } from '@graphql-hive/honeycomb-primitives';
import {
  AppRetireRule,
  type AppRetireRuleValue,
} from '../../../components/blocks/apps/app-retire-rule';
import { ToastProvider, useToast } from '../../../components/floating/toast/toast';
import { MarginNote } from '../../../components/layouts/margin-note/margin-note';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageArticle } from '../../../components/layouts/page/page';
import { appRulesText, appRulesValue } from '../../../fixtures/apps';
import { toastLabels } from '../../../fixtures/labels';
import { FixtureShell } from '../../fixture-shell';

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
  const readOnly = state === 'view only';
  const loading = state === 'loading';
  const [retried, setRetried] = useState(false);
  const failed = state === 'couldn’t load' && !retried;
  const [saved, setSaved] = useState(appRulesValue);
  const [value, setValue] = useState(appRulesValue);
  const [saving, setSaving] = useState(false);

  const errors = errorsOf(value);
  // The numbers of a switched-off rule are hidden, so they can't hold a save back.
  const invalid = value.enabled && Object.values(errors).some(Boolean);
  const dirty = JSON.stringify(value) !== JSON.stringify(saved);

  return (
    <FixtureShell scope="target" startOn={{ section: 'Apps', page: 'Rules' }}>
      {({ toolbar }) => (
        <PageArticle
          toolbar={toolbar}
          head={
            <>
              <PageHead
                titleKind="name"
                overline={text.overline}
                title={text.title}
                lede={text.lede}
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
                disabled: !dirty || saving,
                status: saving
                  ? text.status.saving
                  : dirty && invalid
                    ? text.status.invalid
                    : dirty
                      ? text.status.unsaved
                      : text.status.saved,
                onClick: () => {
                  if (invalid) {
                    return;
                  }
                  setSaving(true);
                  // Nothing is sent: the rules read saved after a moment.
                  window.setTimeout(() => {
                    setSaved(value);
                    setSaving(false);
                    toasts.add({ tone: 'success', title: text.saved });
                  }, 700);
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
 * Figma's Screen / App rules, on Page / Article: when `hive app:retire` lets a deployment on a
 * target go. The switch, the logic and the four numbers are saved together with Save, and a viewer
 * who can't change the target's settings sees them read-only.
 */
export const AppRulesScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: states, default: 'default' },
  }),
  render: values => <TargetAppRules key={values.state} {...values} />,
});
