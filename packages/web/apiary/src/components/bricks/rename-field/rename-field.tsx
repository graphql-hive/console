import { useState } from 'react';
import { Input, useInlineRename } from '@graphql-hive/honeycomb-primitives';
import { renameFieldStyles as styles } from './rename-field.css';

export type RenameFieldProps = {
  /** Names the field for assistive technology: "Rename compare". */
  label: string;
  value: string;
  /** Called with the new name on Enter or when the field is left, or with nothing on Escape. */
  onDone: (name: string | undefined) => void;
  /** The field takes the width it is given, for a list row. Without it the field is 150 wide. */
  fill?: boolean;
};

/** A name turned into a field where it stands, with the text selected. */
export const RenameField = ({ label, value, onDone, fill = false }: RenameFieldProps) => {
  const [text, setText] = useState(value);
  const keys = useInlineRename(onDone);
  return (
    <span className={fill ? styles.fill : styles.field}>
      <Input
        size="sm"
        aria-label={label}
        autoComplete="off"
        spellCheck={false}
        // eslint-disable-next-line jsx-a11y/no-autofocus
        autoFocus
        value={text}
        onChange={event => setText(event.target.value)}
        onFocus={event => event.target.select()}
        {...keys}
      />
    </span>
  );
};
