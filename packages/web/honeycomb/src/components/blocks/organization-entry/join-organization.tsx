import type { ReactElement } from 'react';
import { OrganizationRequest, type OrganizationRequestProps } from './organization-request';

export type JoinOrganizationProps = OrganizationRequestProps;

/**
 * Figma's JoinOrganization: an invitation to accept or leave for later. `ask` covers its valid,
 * joining and failed states; every state with nothing to answer is a `message` the app words.
 */
export function JoinOrganization(props: JoinOrganizationProps): ReactElement {
  return <OrganizationRequest kind="invitation" {...props} />;
}
