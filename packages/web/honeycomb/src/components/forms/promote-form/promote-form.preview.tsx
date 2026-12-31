import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { promoteTargets, version } from '../../../fixtures/history';
import { PromoteForm } from './promote-form';
import { createProjectPreviewStyles } from '../create-project-form/create-project-form.preview.css';

export const nav: NavPath = 'Forms/PromoteForm';

const states = ['default', 'different composition', 'roll back'] as const;
const text = version.promoteForm;
const ours = '0.27.1';

function Shown({ state }: { state: (typeof states)[number] }): ReactElement {
  const rollBack = state === 'roll back';
  const id = rollBack ? 'e27c518' : '8f3a2c1';
  const [target, setTarget] = useState(rollBack ? 'production' : 'staging');
  const targets = promoteTargets.map(entry => ({
    ...entry,
    composition:
      entry.value === 'staging' && state === 'different composition' ? '0.27.3' : entry.composition,
  }));
  const to = targets.find(entry => entry.value === target)!;
  const here = to.value === 'production';
  const differs = to.composition !== ours;
  return (
    <div className={createProjectPreviewStyles.form}>
      <PromoteForm
        targets={targets.map(entry => {
          const live = !rollBack && entry.value === 'production';
          return {
            value: entry.value,
            label: entry.value,
            description: live ? text.alreadyLive : text.serves(entry.serves),
            disabled: live,
          };
        })}
        target={target}
        onTargetChange={setTarget}
        targetHelp={here ? text.rollsBack(to.serves) : text.help(to.serves, to.composition)}
        notice={differs ? text.notice(to.value, to.composition, ours) : undefined}
        command={text.lines(id, to.value)}
        copy={{ label: text.copy, onClick: () => {} }}
        note={`${differs ? '' : text.contracts(to.value)}${text.token(to.value)}`}
        labels={{
          title: text.title(id),
          description: text.description(here),
          target: text.target,
          command: text.command,
        }}
      />
    </div>
  );
}

/** Figma's Promote form, at the width it has under Promote. Picking a target rewrites the command. */
export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
  }),
  render: values => <Shown key={values.state} {...values} />,
});
