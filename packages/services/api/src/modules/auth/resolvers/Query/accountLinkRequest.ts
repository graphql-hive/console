import { Session } from '../../lib/authz';
import { AccountLinking } from '../../providers/account-linking';
import type { QueryResolvers } from './../../../../__generated__/types';

export const accountLinkRequest: NonNullable<QueryResolvers['accountLinkRequest']> = async (
  _,
  { input },
  { injector },
) => {
  const viewer = await injector.get(Session).getViewer();
  const result = await injector.get(AccountLinking).getRequest({
    viewer,
    requestId: input.requestId,
    token: input.token,
  });

  if (!result.ok) {
    return {
      error: {
        message: result.message,
      },
    };
  }

  return {
    ok: result.request,
  };
};
