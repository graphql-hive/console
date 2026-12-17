import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner, SettingRow, ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import { Block } from '../../../components/blocks/block/block';
import {
  BreakingChangeRule,
  type BreakingChangeRuleValue,
} from '../../../components/blocks/check-rules/breaking-change-rule';
import { CompositionRule } from '../../../components/blocks/check-rules/composition-rule';
import { DangerousChangeRule } from '../../../components/blocks/check-rules/dangerous-change-rule';
import { RulesElsewhere } from '../../../components/blocks/check-rules/rules-elsewhere';
import { NoAccessBlock } from '../../../components/blocks/no-access-block/no-access-block';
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
import { nectar, send, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import {
  CheckRulesDocument,
  toFailingTypes,
  toListedKinds,
  toRuleInput,
  toRuleOptions,
  toRuleValue,
  UpdateBreakingChangeRuleDocument,
  UpdateDangerousChangeRuleDocument,
  UpdateFailingDangerousChangesDocument,
  UpdateSelfApprovalDocument,
} from '../../../fixtures/queries/check-rules';
import { lastWeek } from '../../../fixtures/queries/format';
import { FixtureShell, useScreenPlace, type FixtureLink } from '../../fixture-shell';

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
  const place = useScreenPlace('target');
  const reference = {
    bySelector: {
      organizationSlug: place.organization,
      projectSlug: place.project,
      targetSlug: place.target,
    },
  };
  const target = useAnswer(CheckRulesDocument, {
    target: reference,
    week: lastWeek(nectar.now),
  })?.target;
  // The project control only says what kind of project it is where nectar has no such target.
  const monolith = target ? target.project.type === 'SINGLE' : project === 'monolith';
  const pinned = state === 'dangerous changes on';
  const readOnly = state === 'view only' || target?.viewerCanModifySettings === false;
  const [retried, setRetried] = useState(false);
  const loading = state === 'loading';
  const failed = (state === 'couldn’t load' && !retried) || target === null;

  // What nectar holds, or the drawn rule where it has no such target.
  const asked = target ? toRuleValue(target) : checkRulesValue;
  const options = target
    ? toRuleOptions(target)
    : {
        targets: checkRulesTargets,
        clients: checkRulesClients,
        deployments: checkRulesDeployments,
      };
  const conditional = target?.conditionalBreakingChangeConfiguration.isEnabled ?? true;
  const [rule, setRule] = useState(asked);
  const [tried, setTried] = useState(false);

  // The dangerous changes frame turns the rule on with Figma's three kinds, one not saved yet.
  const dangerous = pinned || target?.failDiffOnDangerousChange === true;
  type Kinds = { all: boolean; selected: readonly string[] };
  const savedKinds: Kinds = pinned
    ? { all: false, selected: dangerousChangeSelected.slice(1) }
    : target
      ? {
          all: target.failAllDangerousChanges,
          selected: toListedKinds(target.failDangerousChangeTypes),
        }
      : { all: false, selected: dangerousChangeSelected };
  const [kinds, setKinds] = useState<Kinds>(
    pinned ? { all: false, selected: dangerousChangeSelected } : savedKinds,
  );
  const selfApproval = target?.allowSchemaCheckSelfApproval ?? false;

  // The page starts over from nectar's answer when the shell moves to another target.
  const [heldFor, setHeldFor] = useState(target?.id);
  if (heldFor !== target?.id) {
    setHeldFor(target?.id);
    setRule(asked);
    setKinds(savedKinds);
    setTried(false);
  }
  const savedRule = asked;

  // Says what happened: the title when it went through, or why nectar refused it.
  const told = (title: string, refused?: string) =>
    toasts.add(refused ? { tone: 'danger', title: refused } : { tone: 'success', title });
  const flip = (name: string, change: (on: boolean) => string | undefined) => (on: boolean) =>
    told(on ? text.toasts.on(name) : text.toasts.off(name), change(on));

  const errors = errorsOf(rule);
  const invalid = Object.values(errors).some(Boolean);
  const ruleDirty = JSON.stringify(rule) !== JSON.stringify(savedRule);
  const kindsDirty =
    kinds.all !== savedKinds.all ||
    [...kinds.selected].sort().join() !== [...savedKinds.selected].sort().join();
  const status = (dirty: boolean, wrong = false) =>
    wrong ? text.status.invalid : dirty ? text.status.unsaved : text.status.saved;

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
    <FixtureShell scope="target" {...place.shell} startOn={{ section: 'Checks', page: 'Rules' }}>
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
                onEnabledChange={flip(text.breaking.enabled, on =>
                  send(UpdateBreakingChangeRuleDocument, {
                    input: {
                      target: reference,
                      conditionalBreakingChangeConfiguration: { isEnabled: on },
                    },
                  }),
                )}
                value={rule}
                onValueChange={setRule}
                targets={options.targets}
                clients={options.clients}
                deployments={options.deployments}
                errors={tried || ruleDirty ? errors : undefined}
                readOnly={readOnly}
                save={{
                  label: text.save,
                  disabled: !ruleDirty,
                  status: status(ruleDirty, ruleDirty && invalid),
                  onClick: () => {
                    setTried(true);
                    if (invalid || !target) {
                      return;
                    }
                    told(
                      text.toasts.saved,
                      send(UpdateBreakingChangeRuleDocument, {
                        input: {
                          target: reference,
                          conditionalBreakingChangeConfiguration: toRuleInput(target, rule),
                        },
                      }),
                    );
                  },
                }}
                labels={text.breaking}
              />
              <DangerousChangeRule
                loading={loading}
                enabled={dangerous}
                onEnabledChange={flip(text.dangerous.enabled, on =>
                  send(UpdateDangerousChangeRuleDocument, {
                    input: { target: reference, failDiffOnDangerousChange: on },
                  }),
                )}
                failAll={kinds.all}
                onFailAllChange={all => setKinds({ ...kinds, all })}
                types={dangerousChangeTypes}
                selected={kinds.selected}
                onSelectedChange={selected => setKinds({ ...kinds, selected })}
                notice={text.dangerousNotice}
                readOnly={readOnly}
                save={{
                  label: text.save,
                  disabled: !kindsDirty,
                  status: status(kindsDirty),
                  onClick: () =>
                    told(
                      text.toasts.saved,
                      send(UpdateFailingDangerousChangesDocument, {
                        input: {
                          target: reference,
                          all: kinds.all,
                          failingTypes: toFailingTypes(kinds.selected),
                        },
                      }),
                    ),
                }}
                labels={text.dangerous}
              />
              <Block label={text.approval.title} loading={loading}>
                <SettingRow
                  title={text.approval.enabled}
                  description={text.approval.enabledHelp}
                  checked={selfApproval}
                  onCheckedChange={flip(text.approval.enabled, on =>
                    send(UpdateSelfApprovalDocument, {
                      input: { target: reference, allowSchemaCheckSelfApproval: on },
                    }),
                  )}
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
 * Figma's Screen / Check rules, on Page / Article, with the rules nectar holds for the target the
 * shell is in: everything that decides a check. The three switches are sent at once, the fields
 * under Breaking changes and Dangerous changes are sent with their block's Save, and composition,
 * policy and contracts link to where they are set. A Monolith has no composition or contracts,
 * and lists the base schema.
 */
export const CheckRulesScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: states, default: 'default' },
    project: { type: 'radio', options: projects, default: 'federation' },
    ...sessionControls,
  }),
  render: ({ state, project, ...session }) => (
    <Session {...session}>
      <TargetCheckRules key={`${state}-${project}`} state={state} project={project} />
    </Session>
  ),
});
