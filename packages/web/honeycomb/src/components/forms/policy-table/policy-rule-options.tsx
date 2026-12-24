import { useId, useRef, useState, type ReactElement } from 'react';
import { JsonEditor, type JsonSchema } from '@graphql-hive/apiary/components';
import {
  Field,
  Input,
  LabeledCheckbox,
  Row,
  SegmentedControl,
  Stack,
  Tag,
} from '@graphql-hive/honeycomb-primitives';
import { policyTableStyles as styles } from './policy-table.css';

/** One option of a rule. Each kind is one control, named by the option. */
export type PolicyRuleOption =
  | {
      /** Several on and off options, such as the kinds of definition a rule covers. */
      kind: 'checkboxes';
      items: readonly { name: string; checked: boolean }[];
      onCheckedChange: (name: string, checked: boolean) => void;
    }
  | { kind: 'flag'; name: string; checked: boolean; onCheckedChange: (checked: boolean) => void }
  | {
      /** One of a few values. */
      kind: 'choice';
      name: string;
      value: string;
      choices: readonly string[];
      onValueChange: (value: string) => void;
    }
  | { kind: 'text'; name: string; value: string; onValueChange: (value: string) => void }
  | {
      /** Several values: typed and added with Enter, or picked from `choices`. */
      kind: 'list';
      name: string;
      placeholder: string;
      values: readonly string[];
      choices?: readonly string[];
      onAdd: (value: string) => void;
      onRemove: (value: string) => void;
    }
  | {
      /** A rule set as JSON, such as naming-convention. Problems show under their lines. */
      kind: 'json';
      name: string;
      value: string;
      onValueChange: (value: string) => void;
      schema?: JsonSchema;
    };

export type PolicyRuleOptionsLabels = {
  /** Names a value's remove button: `value => "Remove id"`. */
  remove: (value: string) => string;
};

type Shared = { disabled: boolean; labels: PolicyRuleOptionsLabels };

function CheckOption({
  name,
  checked,
  disabled,
  onCheckedChange,
}: {
  name: string;
  checked: boolean;
  disabled: boolean;
  onCheckedChange: (checked: boolean) => void;
}): ReactElement {
  return (
    <LabeledCheckbox
      label={<span className={styles.checkName}>{name}</span>}
      checked={checked}
      disabled={disabled}
      onCheckedChange={onCheckedChange}
    />
  );
}

function ListOption({
  option,
  disabled,
  labels,
}: Shared & { option: Extract<PolicyRuleOption, { kind: 'list' }> }): ReactElement {
  const [draft, setDraft] = useState('');
  const listId = useId();
  const input = useRef<HTMLInputElement>(null);
  const add = (value: string) => {
    const next = value.trim();
    if (next && !option.values.includes(next)) option.onAdd(next);
    setDraft('');
  };
  return (
    <Stack gap={1.5} align="start">
      <span className={styles.optionName}>{option.name}</span>
      <div className={styles.listField}>
        {/* Stand-in: the browser's own suggestions until honeycomb has a picker. */}
        <Input
          ref={input}
          aria-label={option.name}
          placeholder={option.placeholder}
          value={draft}
          disabled={disabled}
          list={option.choices ? listId : undefined}
          trailingIcon={option.choices ? 'caret-down' : undefined}
          onChange={event => {
            const value = event.currentTarget.value;
            // A pick from the list comes with no inputType, or insertReplacementText; typing never does.
            const { inputType } = event.nativeEvent as InputEvent;
            const picked = !inputType || inputType === 'insertReplacementText';
            if (picked && option.choices?.includes(value)) add(value);
            else setDraft(value);
          }}
          onKeyDown={event => {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            add(draft);
          }}
        />
        {option.choices ? (
          <datalist id={listId}>
            {option.choices
              .filter(choice => !option.values.includes(choice))
              .map(choice => (
                <option key={choice} value={choice} />
              ))}
          </datalist>
        ) : null}
      </div>
      {option.values.length ? (
        <Row gap={1} align="stretch" wrap>
          {option.values.map(value =>
            disabled ? (
              <Tag key={value} mono>
                {value}
              </Tag>
            ) : (
              <Tag
                key={value}
                mono
                removeLabel={labels.remove(value)}
                onRemove={() => {
                  option.onRemove(value);
                  input.current?.focus();
                }}
              >
                {value}
              </Tag>
            ),
          )}
        </Row>
      ) : null}
    </Stack>
  );
}

function PolicyRuleOptionItem({
  option,
  disabled,
  labels,
}: Shared & { option: PolicyRuleOption }): ReactElement {
  switch (option.kind) {
    case 'checkboxes':
      return (
        <div className={styles.checks}>
          {option.items.map(item => (
            <CheckOption
              key={item.name}
              {...item}
              disabled={disabled}
              onCheckedChange={checked => option.onCheckedChange(item.name, checked)}
            />
          ))}
        </div>
      );
    case 'flag':
      return <CheckOption {...option} disabled={disabled} />;
    case 'choice':
      return (
        <Stack gap={1.5} align="start">
          <span className={styles.optionName}>{option.name}</span>
          <SegmentedControl
            size="sm"
            aria-label={option.name}
            value={option.value}
            disabled={disabled}
            onValueChange={option.onValueChange}
            options={option.choices.map(choice => ({ value: choice, label: choice }))}
          />
        </Stack>
      );
    case 'text':
      return (
        <div className={styles.textField}>
          <Field label={option.name}>
            <Input
              value={option.value}
              disabled={disabled}
              onChange={event => option.onValueChange(event.currentTarget.value)}
            />
          </Field>
        </div>
      );
    case 'list':
      return <ListOption option={option} disabled={disabled} labels={labels} />;
    case 'json':
      return (
        <div className={styles.json}>
          <JsonEditor
            label={option.name}
            value={option.value}
            onChange={option.onValueChange}
            schema={option.schema}
            readOnly={disabled}
            frame="bordered"
            height="auto"
          />
        </div>
      );
  }
}

export type PolicyRuleOptionsProps = Shared & { options: readonly PolicyRuleOption[] };

/** A rule's own options, under its row. */
export function PolicyRuleOptions({
  options,
  disabled,
  labels,
}: PolicyRuleOptionsProps): ReactElement {
  return (
    <div className={styles.options}>
      {options.map(option => (
        <PolicyRuleOptionItem
          // A group of checkboxes has no name of its own, so its items name it.
          key={
            option.kind === 'checkboxes'
              ? option.items.map(item => item.name).join(' ')
              : option.name
          }
          option={option}
          disabled={disabled}
          labels={labels}
        />
      ))}
    </div>
  );
}
