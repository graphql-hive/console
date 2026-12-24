import { createContext, useContext } from 'react';

type FieldMessage = { id: string; invalid: boolean };

/**
 * The Field's help or error line, for a control that is not an input: Base UI wires its own
 * controls to the line, and a Select's button has to do it itself.
 */
export const FieldMessageContext = createContext<FieldMessage | undefined>(undefined);

/** What a button that stands in for a field's control spreads, so it is described like an input. */
export function useFieldMessage(invalid?: boolean): {
  'aria-describedby'?: string;
  'aria-invalid'?: true;
} {
  const message = useContext(FieldMessageContext);
  return {
    'aria-describedby': message?.id,
    'aria-invalid': invalid || message?.invalid ? true : undefined,
  };
}
