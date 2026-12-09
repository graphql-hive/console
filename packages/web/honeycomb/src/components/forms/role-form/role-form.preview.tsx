import { useState, type ReactElement } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { membership, schemaReviewerPermissions } from '../../../fixtures/membership';
import { RoleForm } from './role-form';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Forms/RoleForm';

const text = membership.roles.view;

function Held(): ReactElement {
  const [open, setOpen] = useState<readonly string[]>(
    schemaReviewerPermissions.map(group => group.id),
  );
  return (
    <RoleForm
      mode="view"
      title="Schema reviewer"
      description={text.description(
        'Approves failed schema checks on the projects it is given.',
        4,
      )}
      permissions={{
        label: text.permissions,
        groups: schemaReviewerPermissions,
        open,
        onOpenChange: setOpen,
        help: text.help,
      }}
      labels={{ close: text.close }}
      onClose={() => {}}
    />
  );
}

/** Figma's RoleForm, `mode = view`: what a role allows, a group per kind of thing. */
export const View = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div style={{ width: '32.5rem' }}>
      <Held />
    </div>
  </div>
));
