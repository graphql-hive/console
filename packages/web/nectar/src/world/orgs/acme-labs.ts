import { admin, viewer } from '../roles';
import type { Organization } from '../types';

/** A brand-new organization: nobody has made a project yet. */
export const acmeLabs: Organization = {
  slug: 'acme-labs',
  plan: 'HOBBY',
  roles: [admin, viewer],
  members: [
    { person: 'nadia', role: 'Admin', owner: true },
    { person: 'sam', role: 'Admin' },
  ],
  projects: [],
};
