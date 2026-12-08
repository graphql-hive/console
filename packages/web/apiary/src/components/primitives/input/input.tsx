import type { RecipeVariants } from '../../../theme';
import { scope } from '../../../theme/scope';
import { IconButton } from '../../primitives/icon-button/icon-button';
import { Icon, type IconNames } from '../../primitives/icon/icon';
import { inputStyles } from './input.css';

export type InputProps = {
  handleChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  isDisabled?: boolean;
  leftIcon?: IconNames;
  name: string;
  placeholder: string;
  withClearValue?: Pick<
    NonNullable<RecipeVariants<typeof inputStyles.container>>,
    'withClearValue'
  >['withClearValue'];
  value: string;
};

export const Input = ({
  handleChange,
  isDisabled,
  leftIcon,
  name,
  placeholder,
  withClearValue = false,
  value,
}: InputProps) => {
  return (
    <div
      {...scope}
      className={inputStyles.container({
        withClearValue,
        withLeftIcon: !!leftIcon,
      })}
    >
      {leftIcon && (
        <div
          className={inputStyles.iconContainer({ location: 'left' })}
          // attr for targeting in css
          data-location="left"
        >
          <Icon name={leftIcon} size="small" />
        </div>
      )}

      <input
        className={inputStyles.input}
        autoComplete="off"
        disabled={isDisabled}
        id={name}
        name={name}
        onChange={e => handleChange(e)}
        placeholder={placeholder}
        type="text"
        value={value}
      />

      {withClearValue && value && (
        <div className={inputStyles.iconContainer({ location: 'right' })}>
          <IconButton
            ghost
            name="X"
            label="Clear search"
            action={() =>
              handleChange({
                target: { value: '' },
              } as React.ChangeEvent<HTMLInputElement>)
            }
            size="mini"
          />
        </div>
      )}
    </div>
  );
};
