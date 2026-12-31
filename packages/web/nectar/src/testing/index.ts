import type { DocumentNode } from 'graphql';
import { apiSchema } from '../schema/schema';
import { requiredVariables } from './variables';

/** The least an operation needs to run against nectar: a value for each variable it requires. */
export const variablesFor = (document: DocumentNode): Record<string, unknown> =>
  requiredVariables(apiSchema(), document);
