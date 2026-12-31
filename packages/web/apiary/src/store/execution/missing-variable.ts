import { parseVariables } from './parse-variables';

type Declared = { name: string; shape: { required: boolean } };

/**
 * The first required variable with no value, which a run would only get back as an error. Nothing
 * when the variables cannot be read, since that run reports its own error.
 */
export const missingVariable = (
  declared: readonly Declared[],
  variables: string,
): string | undefined => {
  const parsed = parseVariables(variables);
  if (!parsed.ok) return undefined;
  const values = parsed.value ?? {};
  return declared.find(
    variable =>
      variable.shape.required &&
      (values[variable.name] === undefined || values[variable.name] === null),
  )?.name;
};
