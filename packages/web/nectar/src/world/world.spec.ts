import { demoWorld } from './index';
import { admin } from './roles';
import { createWorld } from './world';

test('a member whose role the organization does not have is caught when the world is built', () => {
  expect(() =>
    createWorld({
      ...demoWorld,
      organizations: [
        {
          slug: 'typo',
          plan: 'HOBBY',
          roles: [admin],
          members: [{ person: 'sam', role: 'Admn', owner: true }],
          projects: [],
        },
      ],
    }),
  ).toThrow('typo gives sam the role "Admn", which it does not have.');
});
