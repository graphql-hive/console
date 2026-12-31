import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { membership } from '../../../fixtures/membership';
import { useRoleAccess } from '../../../fixtures/use-role-access';
import { InviteForm, MemberRoleForm } from './member-role-form';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Forms/RoleAccess';

const noop = () => {};
const fieldText = membership.roleFields;

type Values = { form: 'member' | 'group' | 'invite'; access: 'all' | 'selected'; error: boolean };

function Held({ form, access, error }: Values): ReactElement {
  const fields = useRoleAccess({
    startRole: form === 'member' ? 'schema-reviewer' : 'viewer',
    access,
  });
  const [email, setEmail] = useState('tomas@example.org');
  const failed = error ? 'Couldn’t save. Try again.' : undefined;

  if (form === 'invite') {
    const text = membership.invitations.form;
    return (
      <InviteForm
        {...fields}
        title={text.title}
        description={text.description}
        error={failed}
        email={{ label: text.email, value: email, onValueChange: setEmail }}
        labels={{ cancel: fieldText.cancel, submit: text.submit }}
        onCancel={noop}
        onSubmit={noop}
      />
    );
  }
  const text =
    form === 'member'
      ? {
          title: membership.members.changeRole.title('Mira Patel'),
          description: membership.members.changeRole.description('mira@example.com'),
          submit: membership.members.changeRole.submit,
        }
      : {
          title: membership.groups.addRole.title('api-team'),
          description: membership.groups.addRole.description('api-team'),
          submit: membership.groups.addRole.submit,
        };
  return (
    <MemberRoleForm
      {...fields}
      title={text.title}
      description={text.description}
      error={failed}
      labels={{ cancel: fieldText.cancel, submit: text.submit }}
      onCancel={noop}
      onSubmit={noop}
    />
  );
}

/**
 * Figma's MemberRoleForm and InviteForm, `access = all` and `selected`. `member` is Change role,
 * `group` is Give a group a role, `invite` is the sheet's form.
 */
export const Playground = createPreview({
  controls: defineControls({
    form: { type: 'radio', options: ['member', 'group', 'invite'], default: 'member' },
    access: { type: 'radio', options: ['all', 'selected'], default: 'all' },
    error: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <div style={{ width: '32.5rem' }}>
        <Held key={`${values.form} ${values.access}`} {...values} />
      </div>
    </div>
  ),
});
