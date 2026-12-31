import type { GettingStartedStep } from '../components/blocks/getting-started/getting-started';

const docs = { kind: 'external', href: 'https://the-guild.dev/graphql/hive/docs' } as const;

const organizationSteps: GettingStartedStep[] = [
  {
    title: '1 · Create a project',
    body: 'A project is one GraphQL API. Its targets are the places that API runs, usually dev, staging and production.',
    doneText: 'Your first project is created.',
    link: { label: 'New project', href: '#/acme/new-project' },
  },
  {
    title: '2 · Publish a schema',
    body: 'Run hive schema:publish from CI or your terminal to send the first version to a target.',
    doneText: 'Your first schema is published.',
    link: { ...docs, label: 'Publishing schemas' },
  },
  {
    title: '3 · Report usage',
    body: 'Send operations from your gateway or server. Usage fills these charts and tells checks which changes would break clients.',
    doneText: 'Your first operations have arrived.',
    link: { ...docs, label: 'Usage reporting' },
  },
  {
    title: '4 · Invite your team',
    body: 'You’re the only member. Roles decide who can publish schemas and change alerts.',
    doneText: 'Your first invitation is sent.',
    link: { label: 'Invite', href: '#/acme/members/invite' },
  },
];

/**
 * Figma's GettingStarted kind=new-org with the first `done` steps ticked off. Steps tick off in
 * any order in the app; the fixture does them in order.
 */
export const newOrganizationSteps = (done = 0): GettingStartedStep[] =>
  organizationSteps.map((step, index) => ({
    ...step,
    state: index < done ? 'done' : index === done ? 'next' : 'to-do',
  }));

/** Figma's GettingStarted kind=new-member: notes that don't tick off. */
export const newMemberNotes: GettingStartedStep[] = [
  {
    title: 'What’s an organization?',
    body: 'The top level in Hive. It owns your projects, members and billing. Most teams need just one.',
    link: { ...docs, label: 'How Hive is organized' },
  },
  {
    title: 'Projects',
    body: organizationSteps[0]!.body,
    link: { label: 'See projects', href: '#/acme/projects' },
  },
  {
    title: 'This dashboard',
    body: 'Hive starts everyone with these blocks. Edit layout to add, swap or remove them. Your layout is yours; teammates keep their own.',
    link: { label: 'Edit layout', onClick: () => undefined },
  },
];

export const gettingStartedEdge: GettingStartedStep[] = [
  {
    title: '1 · Connect the schema registry of your federated gateway',
    body: 'A much longer explanation than a step should have, to show that a step grows down and never pushes its neighbors off the row, however much there is to say about it.',
    state: 'done',
    doneText:
      'Your gateway is connected, and it has been polling the registry for supergraph updates since 13 Nov.',
  },
  {
    title: '2 · Publish',
    body: 'Short.',
    state: 'next',
    link: { ...docs, label: 'Publishing schemas from a continuous integration pipeline' },
  },
  { title: '3 · No link', body: 'A step with nothing to open.' },
];
