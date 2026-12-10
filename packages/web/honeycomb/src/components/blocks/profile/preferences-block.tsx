import type { ReactElement, ReactNode } from 'react';
import { SettingRow } from '@graphql-hive/honeycomb-primitives';
import { Block, type BlockProps } from '../block/block';
import { profileStyles } from './profile.css';

export type Preference = {
  id: string;
  /** "Only for things that need attention". */
  title: string;
  /** What turning it on changes. */
  description?: ReactNode;
  on: boolean;
  disabled?: boolean;
};

export type PreferencesBlockProps = Pick<
  BlockProps,
  'variant' | 'onVariantChange' | 'styleLabels'
> & {
  /** `loading` shows the settings before their values are known: none can be changed. */
  state?: 'default' | 'loading';
  /** Each takes effect at once. */
  preferences: readonly Preference[];
  onPreferenceChange: (id: string, on: boolean) => void;
  labels: {
    /** The block's name: "Bell", "Activity". */
    title: string;
    /** What these settings decide. */
    description: ReactNode;
  };
};

type ItemProps = Preference & { onChange: PreferencesBlockProps['onPreferenceChange'] };

function PreferencesBlockItem({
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
 * Figma's Bell and Activity blocks, on Profile settings: a person's own switches, which follow
 * them across every organization.
 */
export function PreferencesBlock({
  state = 'default',
  preferences,
  onPreferenceChange,
  labels,
  ...style
}: PreferencesBlockProps): ReactElement {
  const loading = state === 'loading';
  return (
    <Block {...style} label={labels.title}>
      <div className={profileStyles.content} aria-busy={loading || undefined}>
        <p className={profileStyles.text}>{labels.description}</p>
        <div className={profileStyles.rows}>
          {preferences.map(preference => (
            // Figma draws no loading state: switches that can't be changed are a stand-in.
            <PreferencesBlockItem
              key={preference.id}
              {...preference}
              on={loading ? false : preference.on}
              disabled={loading || preference.disabled}
              onChange={onPreferenceChange}
            />
          ))}
        </div>
      </div>
    </Block>
  );
}
