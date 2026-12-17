import { acme } from './orgs/acme';
import { acmeLabs } from './orgs/acme-labs';
import { northwind } from './orgs/northwind';
import { stressTest } from './orgs/stress-test';
import { tidewater } from './orgs/tidewater';
import { people } from './people';
import type { WorldInput } from './world';

/** The world nectar answers from unless it is given another. */
export const demoWorld: WorldInput = {
  people,
  viewer: { person: 'sam' },
  organizations: [acme, acmeLabs, northwind, tidewater, stressTest],
};
