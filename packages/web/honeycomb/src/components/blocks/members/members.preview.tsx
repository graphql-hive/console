import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { BlockStage, BlockStates } from '../../../fixtures/block-states';
import {
  invitationRows,
  invitationRowsEmailFailed,
  invitationRowsExpired,
  invitationRowsLong,
  invitationRowsOverflow,
  invitationRowsReadOnly,
  memberRoles,
} from '../../../fixtures/members';
import { Members, type MembersProps } from './members';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/Members';

const shared = { count: '12', roles: memberRoles, invitationsLabel: 'Pending invitations' };
const footer = { href: '#/acme/members', children: 'All members' };

const states: Record<string, Partial<MembersProps>> = {
  populated: { invitations: invitationRows },
  expired: { invitations: invitationRowsExpired },
  'email-failed': { invitations: invitationRowsEmailFailed },
  overflow: { invitations: invitationRowsOverflow, more: '+ 4 more in Members' },
  'long-emails': { invitations: invitationRowsLong },
  'read-only': {
    invitations: invitationRowsReadOnly,
    footnote: 'Resending needs permission to manage members.',
  },
  none: { invitations: [], empty: 'No invitations waiting.' },
};

export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'select', options: Object.keys(states), default: 'populated' },
    variant: { type: 'radio', options: ['open', 'panel', 'tray'], default: 'panel' },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <BlockStage label="Members" variant={values.variant} footer={footer}>
        <Members {...shared} invitations={[]} {...states[values.state]} />
      </BlockStage>
    </div>
  ),
});

export const Invitations = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.wrap}>
      {Object.entries(states).map(([state, props]) => (
        <BlockStage key={state} label="Members" footer={footer}>
          <Members {...shared} invitations={[]} {...props} />
        </BlockStage>
      ))}
    </div>
  </div>
));

export const States = createPreview(() => (
  <BlockStates
    label="Members"
    layout="wrap"
    skeleton="stat"
    states={[
      { kind: 'no-access', text: 'You don’t have permission to see members.' },
      'loading',
      'error',
    ]}
  />
));
