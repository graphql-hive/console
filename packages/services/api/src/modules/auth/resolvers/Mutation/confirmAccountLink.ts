import { Session } from '../../lib/authz';
import { AccountLinking } from '../../providers/account-linking';
import type { MutationResolvers } from './../../../../__generated__/types';

export const confirmAccountLink: NonNullable<MutationResolvers['confirmAccountLink']> = async (
  _,
  { input },
  { injector },
) => {
  const viewer = await injector.get(Session).getViewer();
  const result = await injector.get(AccountLinking).confirm({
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
    ok: {
      user: result.user,
    },
  };
};
