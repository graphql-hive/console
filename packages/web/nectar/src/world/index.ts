import { acme } from './orgs/acme';
import { acmeLabs } from './orgs/acme-labs';
import { people } from './people';
import type { WorldInput } from './world';

/** The world nectar answers from unless it is given another. */
export const demoWorld: WorldInput = {
  people,
  viewer: { person: 'sam' },
  organizations: [acme, acmeLabs],
};
