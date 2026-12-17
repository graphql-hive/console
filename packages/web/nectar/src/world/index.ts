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
  viewer: {
    person: 'sam',
    hidden: [
      { ago: { days: 26 }, organization: 'acme' },
      {
        ago: { days: 27 },
        banner: 'conditional-breaking-changes-off',
        organization: 'acme',
        project: 'inventory',
        target: 'production',
      },
      {
        ago: { days: 29 },
        banner: 'conditional-breaking-changes-off',
        organization: 'acme',
        project: 'inventory',
        target: 'staging',
      },
    ],
    pins: {
      acme: {
        ungrouped: [
          { type: 'TARGET', project: 'storefront-api', target: 'production' },
          { type: 'GRAPH', project: 'storefront-api', target: 'production', of: 'public-api' },
        ],
        groups: [
          {
            name: 'On-call',
            pins: [
              {
                type: 'ALERT_RULE',
                project: 'storefront-api',
                target: 'production',
                of: 'Slow answers',
              },
              {
                type: 'SAVED_FILTER',
                project: 'storefront-api',
                target: 'production',
                of: 'Mobile apps',
              },
            ],
          },
          {
            name: 'Schema review',
            pins: [
              {
                type: 'SCHEMA_CHECK',
                project: 'storefront-api',
                target: 'production',
                of: 'users',
              },
              { type: 'PROJECT', project: 'billing' },
            ],
          },
          {
            name: 'Release week',
            pins: [{ type: 'TARGET', project: 'inventory', target: 'staging' }],
          },
          { name: 'Ideas', pins: [] },
        ],
      },
    },
  },
  organizations: [acme, acmeLabs, northwind, tidewater, stressTest],
};
