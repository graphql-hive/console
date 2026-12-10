import type { ReactElement, ReactNode } from 'react';
import {
  Banner,
  Button,
  Input,
  Link,
  SegmentedControl,
  Status,
  Tooltip,
  type ButtonAction,
  type LinkProps,
  type StatusProps,
} from '@graphql-hive/honeycomb-primitives';
import { Field } from '../../forms/field/field';
import { Block, type BlockProps } from '../block/block';
import { compositionStyles as styles } from './composition.css';

export type CompositionMethodField = {
  label: string;
  help?: ReactNode;
  error?: ReactNode;
  placeholder?: string;
  value: string;
  /** Left out for a value this person can read and not change. */
  onValueChange?: (value: string) => void;
};

export type CompositionMethodAction = ButtonAction & {
  /** Why this person can't do it. The button stays, disabled, with this in a tip. */
  disabledReason?: string;
};

export type CompositionMethodProps = Pick<
  BlockProps,
  'variant' | 'onVariantChange' | 'styleLabels'
> & {
  state?: 'default' | 'loading';
  /** The methods, in order: Native, External, Legacy v1. */
  options: readonly { value: string; label: string }[];
  /** The method the project composes with. It carries the check. */
  inUse: string;
  /** The method being looked at. Looking at one doesn't switch to it. */
  viewing: string;
  onViewingChange: (method: string) => void;
  /** What the method being looked at is, and whether it is the one in use. */
  description: ReactNode;
  /** External's endpoint, and the secret that signs its requests. */
  endpoint?: CompositionMethodField;
  secret?: CompositionMethodField;
  /** The step this view offers: Use Native, Use External, Save. */
  action?: CompositionMethodAction;
  /** Where a check or a test stands: "Compatible. All 3 targets have the same supergraph." */
  status?: { tone: NonNullable<StatusProps['tone']>; label: ReactNode };
  /** A second step after the status: See report, Run test, Check again. */
  secondaryAction?: ButtonAction;
  /** A link to the docs, under the actions. */
  link?: LinkProps;
  /** What went wrong with a test or a check, in the server's words. */
  error?: ReactNode;
  labels: {
    /** The block's name: "Method". */
    title: string;
    /** Names the choice of method for assistive technology. */
    methods: string;
  };
};

function MethodField({
  field,
  secret,
}: {
  field: CompositionMethodField;
  secret?: boolean;
}): ReactElement {
  return (
    <Field label={field.label} help={field.help} error={field.error}>
      <Input
        type={secret ? 'password' : 'url'}
        autoComplete="off"
        placeholder={field.placeholder}
        value={field.value}
        readOnly={!field.onValueChange}
        onChange={event => field.onValueChange?.(event.currentTarget.value)}
      />
    </Field>
  );
}

function MethodButton({ action }: { action: CompositionMethodAction }): ReactElement {
  const { disabledReason, label, variant = 'secondary', ...button } = action;
  return disabledReason ? (
    <Tooltip content={disabledReason}>
      <Button size="sm" variant={variant} icon={button.icon} disabled focusableWhenDisabled>
        {label}
      </Button>
    </Tooltip>
  ) : (
    <Button size="sm" variant={variant} {...button}>
      {label}
    </Button>
  );
}

/**
 * Figma's CompositionMethod: how a project's subgraphs become a supergraph. Picking a method shows
 * it without switching; the check marks the one in use, and the action switches.
 */
export function CompositionMethod({
  state = 'default',
  options,
  inUse,
  viewing,
  onViewingChange,
  description,
  endpoint,
  secret,
  action,
  status,
  secondaryAction,
  link,
  error,
  labels,
  ...style
}: CompositionMethodProps): ReactElement {
  const actions =
    action || status || secondaryAction ? (
      <div className={styles.actions}>
        {action ? <MethodButton action={action} /> : null}
        {status ? <Status tone={status.tone}>{status.label}</Status> : null}
        {secondaryAction ? <MethodButton action={secondaryAction} /> : null}
      </div>
    ) : null;

  return (
    <Block {...style} label={labels.title} loading={state === 'loading'} skeleton="list">
      <div className={styles.method}>
        <SegmentedControl
          aria-label={labels.methods}
          value={viewing}
          onValueChange={onViewingChange}
          options={options.map(option => ({
            ...option,
            icon: option.value === inUse ? 'check' : undefined,
          }))}
        />
        <p className={styles.text}>{description}</p>
        {endpoint || secret ? (
          <div className={styles.form}>
            {endpoint ? <MethodField field={endpoint} /> : null}
            {secret ? <MethodField field={secret} secret /> : null}
            {actions}
          </div>
        ) : (
          actions
        )}
        {link ? <Link kind="external" {...link} /> : null}
        {error ? (
          <div className={styles.banner}>
            <Banner tone="danger">{error}</Banner>
          </div>
        ) : null}
      </div>
    </Block>
  );
}
