import type { ReactElement, ReactNode } from 'react';
import { SettingRow } from '@graphql-hive/honeycomb-primitives';
import { Field } from '../../forms/field/field';
import { Select, type SelectOption } from '../../forms/select/select';
import { Block, type BlockProps } from '../block/block';
import { singleSignOnStyles as styles } from './single-sign-on.css';

export type JoiningRule = {
  id: string;
  /** "Only invited people can join". */
  title: string;
  /** What turning it on changes. */
  description?: ReactNode;
  on: boolean;
  disabled?: boolean;
};

export type JoiningBlockProps = Pick<BlockProps, 'variant' | 'onVariantChange' | 'styleLabels'> & {
  /** Who may join through single sign-on. Each takes effect at once. */
  rules: readonly JoiningRule[];
  onRuleChange: (id: string, on: boolean) => void;
  /** The role given to everyone who joins through single sign-on. */
  defaultRole: {
    label: string;
    value?: string;
    onValueChange: (value: string) => void;
    options: readonly SelectOption[];
    help?: ReactNode;
  };
  labels: {
    /** The block's name: "Joining". */
    title: string;
    description: ReactNode;
  };
};

type ItemProps = JoiningRule & { onChange: JoiningBlockProps['onRuleChange'] };

function JoiningBlockItem({
  id,
  title,
  description,
  on,
  disabled,
  onChange,
}: ItemProps): ReactElement {
  return (
    <SettingRow
      title={title}
      description={description}
      checked={on}
      onCheckedChange={next => onChange(id, next)}
      disabled={disabled}
    />
  );
}

/**
 * Figma's Joining block, on Single sign-on: who can become a member through the provider and the
 * role they start with.
 */
export function JoiningBlock({
  rules,
  onRuleChange,
  defaultRole,
  labels,
  ...style
}: JoiningBlockProps): ReactElement {
  return (
    <Block {...style} label={labels.title}>
      <div className={styles.content}>
        <p className={styles.text}>{labels.description}</p>
        {rules.map(rule => (
          <JoiningBlockItem key={rule.id} {...rule} onChange={onRuleChange} />
        ))}
        <div className={styles.role}>
          <Field label={defaultRole.label} help={defaultRole.help}>
            <Select
              aria-label={defaultRole.label}
              value={defaultRole.value}
              onValueChange={defaultRole.onValueChange}
              options={defaultRole.options}
            />
          </Field>
        </div>
      </div>
    </Block>
  );
}
