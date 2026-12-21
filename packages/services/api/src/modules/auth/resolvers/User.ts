import { Session } from '../lib/authz';
import { UserSignInMethods } from '../providers/user-sign-in-methods';
import type { UserResolvers } from './../../../__generated__/types';

export const User: Pick<
  UserResolvers,
  | 'displayName'
  | 'email'
  | 'fullName'
  | 'id'
  | 'isAdmin'
  | 'provider'
  | 'providers'
  | 'signInMethods'
> = {
  provider: user => user.providers[0],
  signInMethods: async (user, _, { injector }) => {
    // Which identities can sign in to an account is only shown to its owner.
    const viewer = await injector.get(Session).getViewer();
    if (viewer.id !== user.id) {
      return null;
    }
    return injector.get(UserSignInMethods).listForUser(user.id);
  },
};
