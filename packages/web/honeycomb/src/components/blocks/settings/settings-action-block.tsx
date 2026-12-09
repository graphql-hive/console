import type { ReactElement, ReactNode } from 'react';
import {
  Button,
  Input,
  Status,
  type ButtonAction,
  type StatusProps,
} from '@graphql-hive/honeycomb-primitives';
import { Field } from '../../forms/field/field';
import { Block, type BlockProps } from '../block/block';
import { settingsActionBlockStyles } from './settings-action-block.css';

export type SettingsActionBlockProps = Pick<
  BlockProps,
  'variant' | 'onVariantChange' | 'styleLabels'
> & {
  /** The block's name: "Transfer ownership". */
  label: string;
  /** Where things stand, when there is something to say: "Connected", "Waiting for acceptance". */
  status?: { tone: NonNullable<StatusProps['tone']>; label: string };
  /** What this does and what follows from it, or why it can't be done. */
  description: ReactNode;
  /** Values to read and hand on, such as the addresses an identity provider asks for. */
  fields?: readonly { label: string; value: string }[];
  /** One or two small buttons. A view-only block passes its action disabled, or none. */
  actions?: readonly ButtonAction[];
};

/**
 * Figma's Transfer ownership, Leave organization, GitHub, Slack and Provider blocks: one thing a
 * person can do on a settings page, said in a sentence, with its buttons. The app picks the wording
 * for each state.
 */
export function SettingsActionBlock({
  label,
  status,
  description,
  fields,
  actions,
  ...style
}: SettingsActionBlockProps): ReactElement {
  return (
    <Block {...style} label={label}>
      <div className={settingsActionBlockStyles.content}>
        {status ? <Status tone={status.tone}>{status.label}</Status> : null}
        <p className={settingsActionBlockStyles.text}>{description}</p>
        {fields?.map(field => (
          <div key={field.label} className={settingsActionBlockStyles.field}>
            <Field label={field.label}>
              <Input readOnly value={field.value} />
            </Field>
          </div>
        ))}
        {actions?.length ? (
          <div className={settingsActionBlockStyles.actions}>
            {actions.map(({ label: actionLabel, variant = 'secondary', ...action }, index) => (
              <Button key={index} size="sm" variant={variant} {...action}>
                {actionLabel}
              </Button>
            ))}
          </div>
        ) : null}
      </div>
    </Block>
  );
}
