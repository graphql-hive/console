import type { GitHubChecksBlockLabels } from '../components/blocks/settings/github-checks-block';
import { settingsOrganization as org } from './settings';

const project = 'graphql-hive';

export const githubChecks = {
  names: {
    now: `${org} > schema:check > production`,
    after: `${org} > schema:check > ${project} > production`,
  },
  link: 'Organization settings',
  labels: {
    title: 'GitHub checks',
    description:
      'With two projects reporting to one repository, their checks collide on GitHub. Adding the project name keeps them apart.',
    now: 'Now',
    after: 'After',
    use: 'Use the project name',
    note: 'This can’t be switched back. Update any branch protection rule that names the old check.',
    notConnected: `GitHub isn’t connected for ${org}, so this project’s checks are not reported there. Connect it in the organization’s Settings › Integrations first.`,
    viewOnly:
      'View only. Changing how checks are named needs the Modify project settings permission.',
    on: 'On',
    onDescription:
      'The project name is part of this project’s check names on GitHub. This can’t be switched back.',
  } satisfies GitHubChecksBlockLabels,
};

/** The wording of Figma's Project settings page and its dialogs. */
export const projectSettings = {
  project,
  overline: 'Project',
  title: 'Settings',
  lede: `What ${project} is called, how its checks are named on GitHub, and deleting it.`,
  failed: 'Couldn’t load project settings. Nothing was changed.',
  retry: 'Try again',
  cancel: 'Cancel',
  slugSaved: 'Slug saved',
  // The API's own message: modules/project/providers/project-store.ts.
  slugTaken: 'Project slug is already taken',
  useName: {
    title: 'Use the project name in checks?',
    body: `Checks from this project will be named ${org} > schema:check > ${project} > production. This can’t be switched back. Update any branch protection rule that names the old check.`,
    submit: 'Use the project name',
    done: 'Checks now use the project name',
  },
  delete: {
    label: 'Delete project',
    description: `Deletes every target in ${project}, with its schema versions and usage data. This can’t be undone.`,
    noPermission: `Deletes every target in ${project}, with its schema versions and usage data. Deleting it needs the Delete project permission.`,
    title: `Delete ${project}?`,
    body: 'This deletes 3 targets, with every schema version and all usage data. Tokens for this project stop working at once. It can’t be undone.',
    confirm: `Type ${project} to confirm`,
    submit: 'Delete project',
    done: `${project} deleted`,
  },
  notFound: {
    title: 'This project can’t be found.',
    lede: 'It may have been deleted, or the link may be for another organization.',
    action: 'All projects',
  },
};
