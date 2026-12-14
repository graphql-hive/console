import type { ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { appDeploymentPage, appDeploymentText } from '../../../fixtures/app-deployment';
import { CommandForm } from './command-form';
import { createProjectPreviewStyles } from '../create-project-form/create-project-form.preview.css';

export const nav: NavPath = 'Forms/CommandForm';

const kinds = ['retire', 'retire, unused', 'retire, never used', 'publish'] as const;
const text = appDeploymentText;

const deployments = {
  retire: ['web-app', '4.12.0'],
  'retire, unused': ['android', '2.6.0'],
  'retire, never used': ['checkout-widget', '0.9.0'],
  publish: ['admin', '1.5.0'],
} as const;

function Shown({ kind }: { kind: (typeof kinds)[number] }): ReactElement {
  const [app, version] = deployments[kind];
  const page = appDeploymentPage(app, version)!;
  const verb = kind === 'publish' ? 'publish' : 'retire';
  return (
    <div className={createProjectPreviewStyles.form}>
      <CommandForm
        command={text[verb].lines(page.row)}
        copy={{ label: text.copy, onClick: () => {} }}
        note={
          verb === 'publish'
            ? text.publish.note
            : text.retire.note(page.retire?.answer ?? 'yes', page.retire?.refused)
        }
        labels={{
          title: text[verb].title(page.name),
          description: text[verb].description,
          command: text.command,
        }}
      />
    </div>
  );
}

/**
 * Figma's Retire and Publish forms, the commands with no fields, at the width they have under the action. The note says
 * whether the app rules would refuse a retire.
 */
export const Playground = createPreview({
  controls: defineControls({
    kind: { type: 'select', options: kinds, default: 'retire' },
  }),
  render: values => <Shown key={values.kind} {...values} />,
});
