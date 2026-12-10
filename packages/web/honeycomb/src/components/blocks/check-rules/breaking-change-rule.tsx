import type { ReactElement, ReactNode } from 'react';
import { Checkbox, Input, SegmentedControl, SettingRow } from '@graphql-hive/honeycomb-primitives';
import { Field } from '../../forms/field/field';
import { MultiSelect } from '../../forms/select/multi-select';
import { Block, type BlockProps } from '../block/block';
import { SaveRow, type RuleSave } from './save-row';
import { checkRulesStyles as styles } from './check-rules.css';

export type BreakingChangeFormula = 'percentage' | 'requestCount';

export type BreakingChangeRuleValue = {
  formula: BreakingChangeFormula;
  /** The share of traffic a change has to affect, as typed: "0". */
  percentage: string;
  /** The number of operations a change has to affect, as typed: "1". */
  requestCount: string;
  /** How many days of usage count, as typed: "7". */
  period: string;
  /** The targets whose usage counts. */
  targets: readonly string[];
  /** The clients a change is allowed to break. */
  excludedClients: readonly string[];
  /** The app deployments a change is allowed to break. */
  excludedDeployments: readonly string[];
};

type Option = { value: string; label: string };

export type BreakingChangeRuleProps = Pick<
  BlockProps,
  'variant' | 'onVariantChange' | 'styleLabels' | 'loading'
> & {
  /** Whether a breaking change that real traffic doesn't use passes. Takes effect at once. */
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  value: BreakingChangeRuleValue;
  onValueChange: (value: BreakingChangeRuleValue) => void;
  /** The project's targets. */
  targets: readonly Option[];
  /** The clients seen in the period. */
  clients: readonly Option[];
  /** The target's app deployments. */
  deployments: readonly Option[];
  /** What is wrong with a field, under it. */
  errors?: { threshold?: ReactNode; period?: ReactNode; targets?: ReactNode };
  /** For a viewer who can't change the target's settings: nothing can be edited or saved. */
  readOnly?: boolean;
  /** The Save button under the fields. Left out when `readOnly`. */
  save?: RuleSave;
  labels: {
    /** The block's name: "Breaking changes". */
    title: string;
    /** The switch: "Let unused breaking changes pass". */
    enabled: string;
    enabledHelp: ReactNode;
    /** Over the Percent or Total switch: "Breaks when it affects more than". */
    formula: string;
    formulas: Record<BreakingChangeFormula, string>;
    /** The threshold field under each formula: "Percent", "Operations". */
    threshold: Record<BreakingChangeFormula, string>;
    /** "In the past, days". */
    period: string;
    /** "Count usage in these targets". */
    targets: string;
    excludedClients: string;
    excludedDeployments: string;
    /** What an exclusion field reads with nothing picked, and its first row: "None". */
    none: string;
  };
};

type TargetBoxProps = {
  target: Option;
  checked: boolean;
  disabled: boolean;
  onCheckedChange: (checked: boolean) => void;
};

function TargetBox({ target, checked, disabled, onCheckedChange }: TargetBoxProps): ReactElement {
  return (
    <label className={styles.box} {...(disabled ? { 'data-disabled': '' } : {})}>
      <Checkbox checked={checked} disabled={disabled} onCheckedChange={onCheckedChange} />
      {target.label}
    </label>
  );
}

const names = (picked: readonly string[], options: readonly Option[], none: string) =>
  picked.length === 0
    ? none
    : picked
        .map(value => options.find(option => option.value === value)?.label ?? value)
        .join(', ');

/**
 * Figma's Breaking changes block on Check rules: whether unused breaking changes pass, and the
 * usage rule that decides what counts as used. The switch takes effect at once; the fields under
 * it show only while it is on and are saved together with Save.
 */
export function BreakingChangeRule({
  enabled,
  onEnabledChange,
  value,
  onValueChange,
  targets,
  clients,
  deployments,
  errors = {},
  readOnly = false,
  save,
  labels,
  ...block
}: BreakingChangeRuleProps): ReactElement {
  const set = (next: Partial<BreakingChangeRuleValue>) => onValueChange({ ...value, ...next });
  const threshold = value.formula === 'percentage' ? 'percentage' : 'requestCount';
  return (
    <Block {...block} label={labels.title}>
      <div className={styles.breaking}>
        <SettingRow
          title={labels.enabled}
          description={labels.enabledHelp}
          checked={enabled}
          onCheckedChange={onEnabledChange}
          disabled={readOnly}
        />
        {enabled ? (
          <>
            <div className={styles.fields}>
              <div className={styles.group}>
                <span className={styles.groupLabel}>{labels.formula}</span>
                <SegmentedControl
                  aria-label={labels.formula}
                  value={value.formula}
                  onValueChange={formula => set({ formula: formula as BreakingChangeFormula })}
                  disabled={readOnly}
                  options={[
                    { value: 'percentage', label: labels.formulas.percentage },
                    { value: 'requestCount', label: labels.formulas.requestCount },
                  ]}
                />
              </div>
              <div className={styles.narrow}>
                <Field label={labels.threshold[value.formula]} error={errors.threshold}>
                  <Input
                    inputMode="decimal"
                    value={value[threshold]}
                    readOnly={readOnly}
                    onChange={event => set({ [threshold]: event.currentTarget.value })}
                  />
                </Field>
              </div>
              <div className={styles.medium}>
                <Field label={labels.period} error={errors.period}>
                  <Input
                    inputMode="numeric"
                    value={value.period}
                    readOnly={readOnly}
                    onChange={event => set({ period: event.currentTarget.value })}
                  />
                </Field>
              </div>
            </div>
            <div className={styles.groupWide} role="group" aria-label={labels.targets}>
              <span className={styles.groupLabel}>{labels.targets}</span>
              <div className={styles.boxes}>
                {targets.map(target => (
                  <TargetBox
                    key={target.value}
                    target={target}
                    checked={value.targets.includes(target.value)}
                    disabled={readOnly}
                    onCheckedChange={checked =>
                      set({
                        targets: checked
                          ? [...value.targets, target.value]
                          : value.targets.filter(entry => entry !== target.value),
                      })
                    }
                  />
                ))}
              </div>
              {errors.targets ? <span className={styles.error}>{errors.targets}</span> : null}
            </div>
            <div className={styles.fields}>
              <div className={styles.wide}>
                <Field label={labels.excludedClients}>
                  <MultiSelect
                    aria-label={labels.excludedClients}
                    value={value.excludedClients}
                    onValueChange={excludedClients => set({ excludedClients })}
                    options={clients}
                    allLabel={labels.none}
                    display={names(value.excludedClients, clients, labels.none)}
                    disabled={readOnly}
                  />
                </Field>
              </div>
              <div className={styles.wide}>
                <Field label={labels.excludedDeployments}>
                  <MultiSelect
                    aria-label={labels.excludedDeployments}
                    value={value.excludedDeployments}
                    onValueChange={excludedDeployments => set({ excludedDeployments })}
                    options={deployments}
                    allLabel={labels.none}
                    display={names(value.excludedDeployments, deployments, labels.none)}
                    disabled={readOnly}
                  />
                </Field>
              </div>
            </div>
            {save && !readOnly ? <SaveRow {...save} /> : null}
          </>
        ) : null}
      </div>
    </Block>
  );
}
