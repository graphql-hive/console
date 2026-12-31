import { admin, viewer } from '../roles';
import type { Organization } from '../types';
import { project, small } from './helpers';

/**
 * A small team on the free plan whose one API outgrew it: the month's million operations are used
 * up within its first two days, and nothing is ingested until the next month starts.
 */
export const tidewater: Organization = {
  slug: 'tidewater',
  plan: 'HOBBY',
  roles: [admin, viewer],
  members: [
    { person: 'sam', role: 'Admin', owner: true },
    { person: 'lena', role: 'Viewer' },
  ],
  projects: [
    small(project('bookings', 'SINGLE', { weeks: 22 }, 4_000_000, 'up', 2), 'booking', [
      'guests: Int!',
      'startsAt: String!',
      'status: String!',
    ]),
  ],
};
