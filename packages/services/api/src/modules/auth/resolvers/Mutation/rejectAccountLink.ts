import { AccountLinking } from '../../providers/account-linking';
import type { MutationResolvers } from './../../../../__generated__/types';

export const rejectAccountLink: NonNullable<MutationResolvers['rejectAccountLink']> = async (
  _,
  { input },
  { injector },
) => {
  const result = await injector.get(AccountLinking).reject({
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
      rejected: true,
    },
  };
};
