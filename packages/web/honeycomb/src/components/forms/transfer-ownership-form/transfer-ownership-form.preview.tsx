import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { membership, membershipMembers } from '../../../fixtures/membership';
import { TransferOwnershipForm } from './transfer-ownership-form';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Forms/TransferOwnershipForm';

const text = membership.members.transfer;
const options = membershipMembers
  .filter(member => !member.owner && !member.off)
  .map(member => ({ value: member.id, label: `${member.name} · ${member.email}` }));

function Held({ picked, error }: { picked: boolean; error: boolean }): ReactElement {
  const [owner, setOwner] = useState(picked ? 'mira' : undefined);
  const [typed, setTyped] = useState(picked ? membership.organization : '');
  return (
    <TransferOwnershipForm
      title={text.title}
      description={text.description}
      owner={{
        label: text.owner,
        value: owner,
        onValueChange: setOwner,
        options,
        placeholder: 'Pick a member',
        help: text.ownerHelp,
      }}
      confirm={{
        label: text.confirm,
        value: typed,
        onValueChange: setTyped,
        expected: membership.organization,
      }}
      error={error ? 'Couldn’t send the transfer. Try again.' : undefined}
      labels={{ cancel: membership.roleFields.cancel, submit: text.submit }}
      onCancel={() => {}}
      onSubmit={() => {}}
    />
  );
}

/** Figma's Transfer ownership dialog form. The button works once a member is picked and the slug typed. */
export const Playground = createPreview({
  controls: defineControls({
    picked: { type: 'boolean', default: true },
    error: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <div style={{ width: '26.125rem' }}>
        <Held key={String(values.picked)} {...values} />
      </div>
    </div>
  ),
});
