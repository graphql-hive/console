import type { ReactElement } from 'react';
import { OrganizationRequest, type OrganizationRequestProps } from './organization-request';

export type OwnershipTransferProps = OrganizationRequestProps;

/**
 * A request to take over an organization, to accept or decline. `ask`
 * covers its ask, answering and failed states; the rest are a `message` the app words.
 */
export function OwnershipTransfer(props: OwnershipTransferProps): ReactElement {
  return <OrganizationRequest kind="transfer" {...props} />;
}
