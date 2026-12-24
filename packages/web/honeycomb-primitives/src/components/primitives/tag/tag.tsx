import type { ReactElement, ReactNode } from 'react';
import { Icon, type IconName } from '../../foundations/icon/icon';
import { tagStyles } from './tag.css';

type Removal =
  | { onRemove?: undefined; removeLabel?: undefined }
  | {
      /** Makes the tag a value that can be taken out of a field: an x after the label that calls this. */
      onRemove: () => void;
      /** Names the x for assistive technology: "Remove public". */
      removeLabel: string;
    };

export type TagProps = Removal & {
  tone?: 'neutral' | 'accent' | 'borage' | 'heather';
  /** A 12px icon before the label, in the label's color. */
  icon?: IconName;
  /** Sets the label in the mono face, for hashes and IDs. */
  mono?: boolean;
  children: ReactNode;
};

/** A small label on a fill. For a state with a meaning, use Status. */
export function Tag({
  tone = 'neutral',
  icon,
  mono = false,
  onRemove,
  removeLabel,
  children,
}: TagProps): ReactElement {
  return (
    <span className={tagStyles.tag({ tone, mono, removable: onRemove !== undefined })}>
      {icon ? <Icon name={icon} size={12} /> : null}
      {children}
      {onRemove ? (
        <button
          type="button"
          className={tagStyles.remove}
          aria-label={removeLabel}
          onClick={onRemove}
        >
          <Icon name="x" size={12} />
        </button>
      ) : null}
    </span>
  );
}
