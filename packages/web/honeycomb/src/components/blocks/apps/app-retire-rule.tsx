import type { ReactElement, ReactNode } from 'react';
import { Input, SegmentedControl, SettingRow } from '@graphql-hive/honeycomb-primitives';
import { Field } from '../../forms/field/field';
import { Block, type BlockProps } from '../block/block';
import { SaveRow, type RuleSave } from '../check-rules/save-row';
import { appsStyles as styles } from './apps.css';

export type AppRetireLogic = 'all' | 'any';

export type AppRetireRuleValue = {
  /** Whether retiring is guarded at all. */
  enabled: boolean;
  /** Whether a deployment has to meet every rule or any one of them. */
  logic: AppRetireLogic;
  /** Each number as typed. */
  daysInactive: string;
  daysSinceCreation: string;
  trafficShare: string;
  trafficDays: string;
};

type Numbers = Exclude<keyof AppRetireRuleValue, 'enabled' | 'logic'>;

export type AppRetireRuleProps = Pick<
  BlockProps,
  'variant' | 'onVariantChange' | 'styleLabels' | 'loading'
> & {
  value: AppRetireRuleValue;
  onValueChange: (value: AppRetireRuleValue) => void;
  /** What is wrong with a number, under its field. */
  errors?: Partial<Record<Numbers, ReactNode>>;
  /** For a viewer who can't change the target's settings: nothing can be edited or saved. */
  readOnly?: boolean;
  /** The Save button under the fields. Left out when `readOnly`. */
  save?: RuleSave;
  labels: Record<Numbers, string> & {
    /** The block's name: "Retiring a deployment". */
    title: string;
    /** The switch: "Protect deployments that are still in use". */
    enabled: string;
    enabledHelp: ReactNode;
    /** Over All rules or Any rule: "A deployment can be retired when it meets". */
    logic: string;
    logics: Record<AppRetireLogic, string>;
  };
};

/**
 * Figma's Retiring a deployment block on App rules: whether `hive app:retire` is guarded, and the
 * numbers a deployment has to meet first. The fields show only while the switch is on, and all
 * five settings are saved together with Save.
 */
export function AppRetireRule({
  value,
  onValueChange,
  errors = {},
  readOnly = false,
  save,
  labels,
  ...block
}: AppRetireRuleProps): ReactElement {
  const set = (next: Partial<AppRetireRuleValue>) => onValueChange({ ...value, ...next });
  const number = (key: Numbers) => (
    <Field label={labels[key]} error={errors[key]}>
      <Input
        inputMode="numeric"
        value={value[key]}
        readOnly={readOnly}
        onChange={event => set({ [key]: event.currentTarget.value })}
      />
    </Field>
  );
  return (
    <Block {...block} label={labels.title}>
      <div className={styles.rule}>
        <SettingRow
          title={labels.enabled}
          description={labels.enabledHelp}
          checked={value.enabled}
          onCheckedChange={enabled => set({ enabled })}
          disabled={readOnly}
        />
        {value.enabled ? (
          <>
            <div className={styles.logic}>
              <span className={styles.logicLabel}>{labels.logic}</span>
              <SegmentedControl
                aria-label={labels.logic}
                value={value.logic}
                onValueChange={logic => set({ logic: logic as AppRetireLogic })}
                disabled={readOnly}
                options={[
                  { value: 'all', label: labels.logics.all },
                  { value: 'any', label: labels.logics.any },
                ]}
              />
            </div>
            <div className={styles.pair}>
              {number('daysInactive')}
              {number('daysSinceCreation')}
            </div>
            <div className={styles.pair}>
              {number('trafficShare')}
              {number('trafficDays')}
            </div>
          </>
        ) : null}
        {save && !readOnly ? <SaveRow {...save} /> : null}
      </div>
    </Block>
  );
}
