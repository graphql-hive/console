import type { ReactElement, ReactNode } from 'react';
import { Button, Field, Input, Stack } from '@graphql-hive/honeycomb-primitives';
import { Block, type BlockProps } from '../block/block';
import { profileStyles } from './profile.css';

export type ProfileNameField = {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  /** Why the name can't be saved: "Enter your full name." */
  error?: ReactNode;
};

export type ProfileBlockProps = Pick<BlockProps, 'variant' | 'onVariantChange' | 'styleLabels'> & {
  /** `loading` has no names yet. */
  state?: 'default' | 'loading';
  fullName: ProfileNameField;
  displayName: ProfileNameField;
  onSave: () => void;
  /** Nothing to save, or the save is on its way: Save can't be pressed. */
  saveDisabled?: boolean;
  labels: {
    /** The block's name: "Profile". */
    title: string;
    save: string;
  };
};

/** Figma's Profile block, on Profile settings: the two names a person goes by, and Save. */
export function ProfileBlock({
  state = 'default',
  fullName,
  displayName,
  onSave,
  saveDisabled = false,
  labels,
  ...style
}: ProfileBlockProps): ReactElement {
  const loading = state === 'loading';
  return (
    <Block {...style} label={labels.title}>
      <Stack
        gap={3}
        align="start"
        render={
          <form
            aria-busy={loading || undefined}
            onSubmit={event => {
              event.preventDefault();
              onSave();
            }}
          />
        }
      >
        {[fullName, displayName].map((field, index) => (
          <div key={index} className={profileStyles.field}>
            {/* Figma draws no rejected name: the Field's error line is a stand-in. */}
            <Field label={field.label} error={loading ? undefined : field.error}>
              <Input
                value={loading ? '' : field.value}
                onChange={event => field.onValueChange(event.currentTarget.value)}
                disabled={loading}
                autoComplete="off"
              />
            </Field>
          </div>
        ))}
        {/* Figma draws no saving state: a disabled Save is a stand-in. */}
        <Button type="submit" variant="primary" disabled={loading || saveDisabled}>
          {labels.save}
        </Button>
      </Stack>
    </Block>
  );
}
