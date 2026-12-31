import { forwardRef, type ComponentPropsWithoutRef, type ReactNode, type Ref } from 'react';
import { Button as BaseButton } from '@base-ui/react/button';
import { Tooltip } from '../../floating/tooltip/tooltip';
import { Icon, type IconName } from '../../foundations/icon/icon';
import { KeyCombo } from '../kbd/kbd';
import { buttonStyles } from './button.css';

type Shared = Omit<BaseButton.Props, 'className' | 'style' | 'children'> & {
  /** One `primary` per view. `danger` is for destructive actions. */
  variant?: 'primary' | 'soft' | 'secondary' | 'ghost' | 'danger';
  /** Makes the button a link. With a router, wrap `Button` once (TanStack's `createLink`). */
  href?: string;
  target?: string;
  rel?: string;
};

export type LabelButtonProps = Shared & {
  iconOnly?: false;
  size?: 'md' | 'sm';
  /** A 16px icon before the label, in the label's color. */
  icon?: IconName;
  /** The keys that trigger this button, shown as keycaps after the label. */
  shortcut?: readonly string[];
  children: ReactNode;
};

type IconOnlyButtonProps = Shared & {
  iconOnly: true;
  icon: IconName;
  /** What the button does: its tooltip and its name for assistive technology. An icon alone says nothing. */
  label: string;
  /** Pass `false` where something around the button already shows a tooltip for it. */
  tooltip?: boolean;
} & (
    | {
        size?: 'md' | 'sm';
        /** Marks unseen activity. Say so in `label` too, such as "Activity, 3 new". */
        dot?: boolean;
      }
    | {
        /** `xs` is for tight places, is drawn for `ghost` only and takes no dot. */
        size: 'xs';
        dot?: never;
      }
  );

export type ButtonProps = LabelButtonProps | IconOnlyButtonProps;

/** A button given as data, for a component that draws its own buttons. */
export type ButtonAction = {
  label: ReactNode;
  onClick: () => void;
  variant?: Shared['variant'];
  icon?: IconName;
  disabled?: boolean;
};

type RootProps = Omit<Shared, 'variant'> & { className: string; children: ReactNode };

/** A real anchor when given `href`, so it reads as a link and opens in a new tab like one. */
const Root = forwardRef<HTMLElement, RootProps>(function Root({ href, target, rel, ...rest }, ref) {
  if (href === undefined) {
    return <BaseButton ref={ref} {...rest} />;
  }
  const { disabled, focusableWhenDisabled: _f, nativeButton: _n, render: _r, ...anchor } = rest;
  return (
    // oxlint-disable-next-line jsx-a11y/anchor-has-content -- the content arrives in the spread props
    <a
      ref={ref as Ref<HTMLAnchorElement>}
      {...(anchor as ComponentPropsWithoutRef<'a'>)}
      href={disabled ? undefined : href}
      target={target}
      rel={rel}
      aria-disabled={disabled || undefined}
      data-disabled={disabled ? '' : undefined}
    />
  );
});

/**
 * A button. Disabled is the resting look at half opacity; pass `focusableWhenDisabled` and pair
 * it with a tooltip that says why.
 */
export const Button = forwardRef<HTMLElement, ButtonProps>(function Button(props, ref) {
  if (props.iconOnly) {
    const {
      variant = 'secondary',
      size = 'md',
      iconOnly: _,
      icon,
      label,
      tooltip = true,
      dot,
      ...rest
    } = props;
    // No tip while the button's own menu or popover is open under it.
    const expanded = rest['aria-expanded'] === true || rest['aria-expanded'] === 'true';
    return (
      <Tooltip content={label} disabled={!tooltip || expanded}>
        <Root
          ref={ref}
          {...rest}
          className={buttonStyles.button({ variant, size, iconOnly: true })}
          aria-label={label}
        >
          {dot ? (
            <span className={buttonStyles.iconWrap}>
              <Icon name={icon} />
              <span className={buttonStyles.dot} />
            </span>
          ) : (
            <Icon name={icon} />
          )}
        </Root>
      </Tooltip>
    );
  }

  const {
    variant = 'secondary',
    size = 'md',
    iconOnly: _,
    icon,
    shortcut,
    children,
    ...rest
  } = props;
  return (
    <Root ref={ref} {...rest} className={buttonStyles.button({ variant, size, iconOnly: false })}>
      {icon ? <Icon name={icon} /> : null}
      {children}
      {shortcut ? <KeyCombo keys={shortcut} size={size} /> : null}
    </Root>
  );
});
