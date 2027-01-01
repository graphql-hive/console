import { style } from '../../../theme';

// A heading's label can be set in capitals, which the name being typed should not be.
const plain = { display: 'flex', textTransform: 'none', letterSpacing: 'normal' } as const;

export const renameFieldStyles = {
  field: style({ ...plain, width: '9.375rem' }, 'rename-field'),
  fill: style({ ...plain, flex: 1, minWidth: 0 }, 'rename-field-fill'),
};
