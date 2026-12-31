import { forwardRef } from 'react';
import { Tooltip } from '../../floating/tooltip/tooltip';
import type { IconName } from '../../foundations/icon/icon';
import { Button } from '../button/button';
import { useCopied } from './use-copied';

export type CopyButtonProps = {
  /** What the button does: "Copy link", "Copy SDL". */
  label: string;
  /** Shown for a moment after copying: "Link copied", "Copied". */
  copiedLabel: string;
  /** Copies. When it returns a promise, the button says copied only once that resolves. */
  onCopy: () => void | Promise<void>;
  /** Turns into a check for the moment after copying. `copy` when `iconOnly` and left out. */
  icon?: IconName;
  /** Only the icon, with the label in a tip that stays open to say it was copied. */
  iconOnly?: boolean;
  variant?: 'secondary' | 'ghost';
  size?: 'md' | 'sm';
  disabled?: boolean;
};

/** A button that copies something and says so for a moment after. */
export const CopyButton = forwardRef<HTMLElement, CopyButtonProps>(function CopyButton(
  { label, copiedLabel, onCopy, icon, iconOnly = false, variant = 'ghost', size = 'sm', disabled },
  ref,
) {
  const [copied, markCopied] = useCopied();
  const copy = () => {
    void Promise.resolve()
      .then(onCopy)
      .then(
        () => markCopied(true),
        () => undefined,
      );
  };

  if (iconOnly) {
    return (
      <Tooltip content={copied ? copiedLabel : label} closeOnClick={false}>
        <Button
          ref={ref}
          tooltip={false}
          iconOnly
          variant={variant}
          size={size}
          icon={copied ? 'check' : (icon ?? 'copy')}
          label={label}
          disabled={disabled}
          onClick={copy}
        />
      </Tooltip>
    );
  }

  return (
    <Button
      ref={ref}
      variant={variant}
      size={size}
      icon={icon === undefined ? undefined : copied ? 'check' : icon}
      disabled={disabled}
      onClick={copy}
    >
      {copied ? copiedLabel : label}
    </Button>
  );
});
