import type { ReactElement, ReactNode } from 'react';
import { SegmentedControl } from '@graphql-hive/honeycomb-primitives';
import { AccessList, type AccessListProps } from '../access-list/access-list';
import { Field } from '../field/field';
import { Select, type SelectOption } from '../select/select';
import { roleAccessStyles as styles } from './role-access.css';

export type AccessScope = 'all' | 'selected';

export type RoleAccessProps = {
  /** What the person can do. `help` is the picked role's description. */
  role: {
    label: string;
    value?: string;
    onValueChange(value: string): void;
    /** A role the viewer may not give is `disabled`, with why as its `description`. */
    options: readonly SelectOption[];
    placeholder?: string;
    help?: ReactNode;
    error?: ReactNode;
  };
  /** Where the role applies. `help` says what the picked scope means. */
  access: {
    label: string;
    value: AccessScope;
    onValueChange(value: AccessScope): void;
    /** The two choices' names. Without them there is no choice and the list always shows. */
    options?: Record<AccessScope, string>;
    help?: ReactNode;
    error?: ReactNode;
    /** The lines of access, shown for `selected`. */
    list: AccessListProps;
  };
};

export type AccessFieldProps = RoleAccessProps['access'];

/** Where something applies: everything, or the lines of an AccessList. */
export function AccessField({
  label,
  value,
  onValueChange,
  options,
  help,
  error,
  list,
}: AccessFieldProps): ReactElement {
  return (
    <Field label={label} help={help} error={error}>
      <div className={styles.access}>
        {options ? (
          <div className={styles.segments}>
            <SegmentedControl
              aria-label={label}
              value={value}
              onValueChange={next => onValueChange(next as AccessScope)}
              options={[
                { value: 'all', label: options.all },
                { value: 'selected', label: options.selected },
              ]}
            />
          </div>
        ) : null}
        {value === 'selected' || !options ? <AccessList {...list} /> : null}
      </div>
    </Field>
  );
}

/** The two fields every way of giving a role shares: the role, and where it applies. */
export function RoleAccessFields({ role, access }: RoleAccessProps): ReactElement {
  return (
    <>
      <Field label={role.label} help={role.help} error={role.error}>
        <Select
          aria-label={role.label}
          value={role.value}
          onValueChange={role.onValueChange}
          options={role.options}
          placeholder={role.placeholder}
          invalid={!!role.error}
        />
      </Field>
      <AccessField {...access} />
    </>
  );
}
