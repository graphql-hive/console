import { useId } from 'react';
import { Checkbox } from '@base-ui/react/checkbox';
import { Radio } from '@base-ui/react/radio';
import { RadioGroup } from '@base-ui/react/radio-group';
import { ShortcutKeys } from '../../../../keyboard/shortcut-keys';
import { useLabels } from '../../../../labels/use-labels';
import { useAppStore } from '../../../../state';
import type { ObjectFieldInsertionMode } from '../../../../store';
import type { SchemaTreeLabels } from '../schema-tree.labels';
import { settingsContentStyles } from './settings-content.css';

/**
 * Schema tree settings popover content, bound directly to shared state so the
 * toggle action reads the live value.
 *
 * A setting that also has a shortcut shows it here. The panel is where someone
 * goes to look for a behavior, so it is the natural place to learn the faster
 * way to reach it, and reading the keys from the registry means the note cannot
 * drift from the binding that fires.
 */
export type SettingsContentProps = {
  /** False for a browse-only tree, where insertion settings do not apply. */
  showInsertion?: boolean;
  /** Strings for this placement, over the provider's. */
  labels?: Partial<SchemaTreeLabels>;
};

export const SettingsContent = ({ showInsertion = true, labels: own }: SettingsContentProps) => {
  const labels = useLabels('schemaTree', own);
  const options: { value: ObjectFieldInsertionMode; label: string }[] = [
    { value: 'typename', label: labels.insertTypename },
    { value: 'bare', label: labels.noSubselection },
  ];
  const {
    objectFieldInsertionMode: mode,
    setObjectFieldInsertionMode: setMode,
    showFieldTypes,
    setShowFieldTypes,
  } = useAppStore.pick(
    'objectFieldInsertionMode',
    'setObjectFieldInsertionMode',
    'showFieldTypes',
    'setShowFieldTypes',
  );
  // Associates the label with the control explicitly, so the pairing survives
  // the extra markup the shortcut chip needs and two panels never share an id.
  const showTypesId = useId();

  return (
    <div className={settingsContentStyles.container}>
      {showInsertion && (
        <>
          {/* The shortcut flips the pair rather than picking one option, so it
              sits with the heading instead of on either radio. */}
          <div className={settingsContentStyles.titleRow}>
            <span className={settingsContentStyles.title}>{labels.insertion}</span>
            <ShortcutKeys shortcut="schema-tree.toggle-insertion-mode" />
          </div>
          <RadioGroup
            className={settingsContentStyles.group}
            value={mode}
            onValueChange={value => setMode(value)}
          >
            {options.map(option => (
              <label key={option.value} className={settingsContentStyles.option}>
                <Radio.Root className={settingsContentStyles.radio} value={option.value}>
                  <Radio.Indicator className={settingsContentStyles.indicator} />
                </Radio.Root>
                {option.label}
              </label>
            ))}
          </RadioGroup>

          <span className={settingsContentStyles.divider} />
        </>
      )}

      <div className={settingsContentStyles.title}>{labels.display}</div>
      <div className={settingsContentStyles.group}>
        <label className={settingsContentStyles.shortcutOption} htmlFor={showTypesId}>
          <Checkbox.Root
            id={showTypesId}
            className={settingsContentStyles.checkbox}
            checked={showFieldTypes}
            onCheckedChange={setShowFieldTypes}
          >
            <Checkbox.Indicator className={settingsContentStyles.checkIndicator} />
          </Checkbox.Root>
          <span className={settingsContentStyles.optionText}>{labels.showReturnTypes}</span>
          <ShortcutKeys shortcut="schema-tree.toggle-field-types" />
        </label>
      </div>
    </div>
  );
};
