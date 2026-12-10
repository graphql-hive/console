import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner, SettingRow } from '@graphql-hive/honeycomb-primitives';
import { Block } from '../../../components/blocks/block/block';
import {
  BreakingChangeRule,
  type BreakingChangeRuleValue,
} from '../../../components/blocks/check-rules/breaking-change-rule';
import { CompositionRule } from '../../../components/blocks/check-rules/composition-rule';
import { DangerousChangeRule } from '../../../components/blocks/check-rules/dangerous-change-rule';
import { RulesElsewhere } from '../../../components/blocks/check-rules/rules-elsewhere';
import { NoAccessBlock } from '../../../components/blocks/no-access-block/no-access-block';
import { ToastProvider, useToast } from '../../../components/floating/toast/toast';
import { MarginNote } from '../../../components/layouts/margin-note/margin-note';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageArticle } from '../../../components/layouts/page/page';
import {
  checkRulesClients,
  checkRulesDeployments,
  checkRulesPage,
  checkRulesTargets,
  checkRulesValue,
  dangerousChangeSelected,
  dangerousChangeTypes,
} from '../../../fixtures/check-rules';
import { toastLabels } from '../../../fixtures/labels';
import { FixtureShell, type FixtureLink } from '../../fixture-shell';

export const nav: NavPath = 'Screens/Target/Checks/Rules';

const states = [
  'default',
  'dangerous changes on',
  'view only',
  'loading',
  'couldn’t load',
  'no access',
] as const;
const projects = ['federation', 'monolith'] as const;

type Props = {
  state: (typeof states)[number];
  project: (typeof projects)[number];
  /** Where the links to the pages that set a rule go, by the link's label. */
  linkTo?: (label: string) => FixtureLink | undefined;
  /** See report, on the banner about the next composition version. */
  onOpenReport?: () => void;
};

const text = checkRulesPage;
type Saving = 'saved' | 'saving';

const whole = (value: string) => /^\d+$/.test(value.trim());

function errorsOf(value: BreakingChangeRuleValue) {
  const percent = Number(value.percentage);
  return {
    threshold:
      value.formula === 'percentage'
        ? value.percentage.trim() === '' || Number.isNaN(percent) || percent < 0 || percent > 100
          ? text.errors.percentage
          : undefined
        : !whole(value.requestCount) || Number(value.requestCount) < 1
          ? text.errors.requestCount
          : undefined,
    period: !whole(value.period) || Number(value.period) < 1 ? text.errors.period : undefined,
    targets: value.targets.length === 0 ? text.errors.targets : undefined,
  };
}

export function CheckRules({ state, project, linkTo, onOpenReport }: Props): ReactElement {
  const toasts = useToast();
  const monolith = project === 'monolith';
  const pinned = state === 'dangerous changes on';
  const readOnly = state === 'view only';
  const [retried, setRetried] = useState(false);
  const loading = state === 'loading';
  const failed = state === 'couldn’t load' && !retried;

  const [conditional, setConditional] = useState(true);
  const [savedRule, setSavedRule] = useState(checkRulesValue);
  const [rule, setRule] = useState(checkRulesValue);
  const [ruleSaving, setRuleSaving] = useState<Saving>('saved');
  const [tried, setTried] = useState(false);

  const [dangerous, setDangerous] = useState(pinned);
  type Kinds = { all: boolean; selected: readonly string[] };
  const [savedKinds, setSavedKinds] = useState<Kinds>({
    all: false,
    selected: dangerousChangeSelected,
  });
  // Figma's frame: FIELD_ARGUMENT_ADDED was just ticked and not saved yet.
  const [kinds, setKinds] = useState<Kinds>({
    all: false,
    selected: pinned ? dangerousChangeSelected : dangerousChangeSelected.slice(1),
  });
  const [kindsSaving, setKindsSaving] = useState<Saving>('saved');
  const [selfApproval, setSelfApproval] = useState(false);

  const flip = (name: string, set: (on: boolean) => void) => (on: boolean) => {
    set(on);
    toasts.add({ tone: 'success', title: on ? text.toasts.on(name) : text.toasts.off(name) });
  };

  const errors = errorsOf(rule);
  const invalid = Object.values(errors).some(Boolean);
  const ruleDirty = JSON.stringify(rule) !== JSON.stringify(savedRule);
  const kindsDirty =
    kinds.all !== savedKinds.all ||
    [...kinds.selected].sort().join() !== [...savedKinds.selected].sort().join();
  const status = (dirty: boolean, saving: Saving, wrong = false) =>
    saving === 'saving'
      ? text.status.saving
      : wrong
        ? text.status.invalid
        : dirty
          ? text.status.unsaved
          : text.status.saved;
  // Nothing is sent: the fields read saved after a moment.
  const later = (done: () => void) => window.setTimeout(done, 700);

  const link = (label: string) => ({ children: label, href: '#', ...linkTo?.(label) });
  const elsewhere = [
    text.elsewhere.policy,
    monolith ? text.elsewhere.baseSchema : text.elsewhere.contracts,
  ].map(entry => ({ rule: entry.rule, now: entry.now, link: link(entry.link) }));
  const notes: typeof text.notes = [
    ...text.notes,
    ...(pinned && !monolith ? [text.pinnedNote] : []),
  ];

  return (
    <FixtureShell scope="target" startOn={{ section: 'Checks', page: 'Rules' }}>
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
              {state === 'default' && !monolith ? (
                <Banner
                  tone="warning"
                  action={{ label: text.upgrade.action, onClick: () => onOpenReport?.() }}
                >
                  {text.upgrade.text}
                </Banner>
              ) : null}
            </>
          }
          notes={
            failed || state === 'no access'
              ? undefined
              : notes.map(note => (
                  <MarginNote
                    key={note.title}
                    tone="neutral"
                    title={note.title}
                    link={
                      note.link ? { ...note.link, target: '_blank', rel: 'noreferrer' } : undefined
                    }
                  >
                    {note.body}
                  </MarginNote>
                ))
          }
        >
          {failed ? null : state === 'no access' ? (
            <NoAccessBlock labels={text.noAccess} />
          ) : (
            <>
              {monolith ? null : (
                <CompositionRule
                  loading={loading}
                  rows={text.composition.rows(pinned)}
                  link={link(text.composition.link)}
                  labels={text.composition}
                />
              )}
              <BreakingChangeRule
                loading={loading}
                enabled={conditional}
                onEnabledChange={flip(text.breaking.enabled, setConditional)}
                value={rule}
                onValueChange={setRule}
                targets={checkRulesTargets}
                clients={checkRulesClients}
                deployments={checkRulesDeployments}
                errors={tried || ruleDirty ? errors : undefined}
                readOnly={readOnly}
                save={{
                  label: text.save,
                  disabled: !ruleDirty || ruleSaving === 'saving',
                  status: status(ruleDirty, ruleSaving, ruleDirty && invalid),
                  onClick: () => {
                    setTried(true);
                    if (invalid) {
                      return;
                    }
                    setRuleSaving('saving');
                    later(() => {
                      setSavedRule(rule);
                      setRuleSaving('saved');
                      toasts.add({ tone: 'success', title: text.toasts.saved });
                    });
                  },
                }}
                labels={text.breaking}
              />
              <DangerousChangeRule
                loading={loading}
                enabled={dangerous}
                onEnabledChange={flip(text.dangerous.enabled, setDangerous)}
                failAll={kinds.all}
                onFailAllChange={all => setKinds({ ...kinds, all })}
                types={dangerousChangeTypes}
                selected={kinds.selected}
                onSelectedChange={selected => setKinds({ ...kinds, selected })}
                notice={text.dangerousNotice}
                readOnly={readOnly}
                save={{
                  label: text.save,
                  disabled: !kindsDirty || kindsSaving === 'saving',
                  status: status(kindsDirty, kindsSaving),
                  onClick: () => {
                    setKindsSaving('saving');
                    later(() => {
                      setSavedKinds(kinds);
                      setKindsSaving('saved');
                      toasts.add({ tone: 'success', title: text.toasts.saved });
                    });
                  },
                }}
                labels={text.dangerous}
              />
              <Block label={text.approval.title} loading={loading}>
                <SettingRow
                  title={text.approval.enabled}
                  description={text.approval.enabledHelp}
                  checked={selfApproval}
                  onCheckedChange={flip(text.approval.enabled, setSelfApproval)}
                  disabled={readOnly}
                />
              </Block>
              <RulesElsewhere loading={loading} rules={elsewhere} labels={text.elsewhere} />
            </>
          )}
        </PageArticle>
      )}
    </FixtureShell>
  );
}

export function TargetCheckRules(props: Props): ReactElement {
  return (
    <ToastProvider labels={toastLabels}>
      <CheckRules {...props} />
    </ToastProvider>
  );
}

/**
 * Figma's Screen / Check rules, on Page / Article: everything that decides a check. The three
 * switches take effect at once, the fields under Breaking changes and Dangerous changes are saved
 * with their block's Save, and composition, policy and contracts link to where they are set. A
 * Monolith has no composition or contracts, and lists the base schema.
 */
export const CheckRulesScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: states, default: 'default' },
    project: { type: 'radio', options: projects, default: 'federation' },
  }),
  render: values => <TargetCheckRules key={`${values.state}-${values.project}`} {...values} />,
});
