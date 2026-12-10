import type { ReactElement, ReactNode } from 'react';
import { Banner, Checkbox, SettingRow } from '@graphql-hive/honeycomb-primitives';
import { Block, type BlockProps } from '../block/block';
import { SaveRow, type RuleSave } from './save-row';
import { checkRulesStyles as styles } from './check-rules.css';

export type DangerousChangeRuleProps = Pick<
  BlockProps,
  'variant' | 'onVariantChange' | 'styleLabels' | 'loading'
> & {
  /** Whether a dangerous change fails a check. Takes effect at once. */
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  /** Every kind of dangerous change fails, whatever `selected` holds. */
  failAll: boolean;
  onFailAllChange: (failAll: boolean) => void;
  /** Every kind of dangerous change, in the order to list them. */
  types: readonly string[];
  /** The kinds that fail a check. */
  selected: readonly string[];
  onSelectedChange: (selected: readonly string[]) => void;
  /** Under the switch while the rule is on, such as what approvals need to carry over. */
  notice?: ReactNode;
  /** For a viewer who can't change the target's settings: nothing can be edited or saved. */
  readOnly?: boolean;
  /** The Save button under the list. Left out when `readOnly`. */
  save?: RuleSave;
  labels: {
    /** The block's name: "Dangerous changes". */
    title: string;
    /** The switch: "Fail on dangerous changes". */
    enabled: string;
    enabledHelp: ReactNode;
    /** "Fail on all of them". */
    failAll: string;
    /** Names the list of kinds for assistive technology. */
    types: string;
  };
};

type TypeBoxProps = {
  type: string;
  checked: boolean;
  disabled: boolean;
  onCheckedChange: (checked: boolean) => void;
};

function TypeBox({ type, checked, disabled, onCheckedChange }: TypeBoxProps): ReactElement {
  return (
    <li className={styles.type}>
      <label className={styles.box} {...(disabled ? { 'data-disabled': '' } : {})}>
        <Checkbox checked={checked} disabled={disabled} onCheckedChange={onCheckedChange} />
        <span className={styles.typeName}>{type}</span>
      </label>
    </li>
  );
}

/**
 * Figma's Dangerous changes block on Check rules: whether dangerous changes fail a check, and
 * which kinds. The switch takes effect at once; the list shows only while it is on and is saved
 * with Save.
 */
export function DangerousChangeRule({
  enabled,
  onEnabledChange,
  failAll,
  onFailAllChange,
  types,
  selected,
  onSelectedChange,
  notice,
  readOnly = false,
  save,
  labels,
  ...block
}: DangerousChangeRuleProps): ReactElement {
  return (
    <Block {...block} label={labels.title}>
      <div className={styles.dangerous}>
        <SettingRow
          title={labels.enabled}
          description={labels.enabledHelp}
          checked={enabled}
          onCheckedChange={onEnabledChange}
          disabled={readOnly}
        />
        {enabled ? (
          <>
            {notice ? <Banner tone="info">{notice}</Banner> : null}
            <label className={styles.box} {...(readOnly ? { 'data-disabled': '' } : {})}>
              <Checkbox checked={failAll} disabled={readOnly} onCheckedChange={onFailAllChange} />
              {labels.failAll}
            </label>
            <ul className={styles.types} aria-label={labels.types}>
              {types.map(type => (
                <TypeBox
                  key={type}
                  type={type}
                  checked={failAll || selected.includes(type)}
                  disabled={readOnly || failAll}
                  onCheckedChange={checked =>
                    onSelectedChange(
                      checked ? [...selected, type] : selected.filter(entry => entry !== type),
                    )
                  }
                />
              ))}
            </ul>
            {save && !readOnly ? <SaveRow {...save} /> : null}
          </>
        ) : null}
      </div>
    </Block>
  );
}
