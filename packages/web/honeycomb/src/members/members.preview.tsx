import type { ReactNode } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { BlockMessage } from '../block-message/block-message';
import { Block } from '../block/block';
import {
  invitationRows,
  invitationRowsEmailFailed,
  invitationRowsExpired,
  invitationRowsLong,
  invitationRowsOverflow,
  invitationRowsReadOnly,
  memberRoles,
} from '../fixtures/members';
import { Members, type MembersProps } from './members';
import { blockPreviewStyles } from '../block/block.preview.css';
import { membersPreviewStyles } from './members.preview.css';

export const nav: NavPath = 'Blocks/Members';

const shared = { count: '12', roles: memberRoles, invitationsLabel: 'Pending invitations' };
const footer = { href: '#/acme/members', children: 'All members' };

function Stage({ children }: { children: ReactNode }) {
  return (
    <div className={membersPreviewStyles.width}>
      <Block label="Members" variant="panel" footer={footer}>
        {children}
      </Block>
    </div>
  );
}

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
      <div className={membersPreviewStyles.width}>
        <Block label="Members" variant={values.variant} footer={footer}>
          <Members {...shared} invitations={[]} {...states[values.state]} />
        </Block>
      </div>
    </div>
  ),
});

export const Invitations = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={membersPreviewStyles.states}>
      {Object.entries(states).map(([state, props]) => (
        <Stage key={state}>
          <Members {...shared} invitations={[]} {...props} />
        </Stage>
      ))}
    </div>
  </div>
));

export const States = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={membersPreviewStyles.states}>
      <div className={membersPreviewStyles.width}>
        <Block label="Members" variant="panel">
          <BlockMessage kind="no-access">You don’t have permission to see members.</BlockMessage>
        </Block>
      </div>
      <div className={membersPreviewStyles.width}>
        <Block label="Members" variant="panel" loading skeleton="stat" />
      </div>
      <div className={membersPreviewStyles.width}>
        <Block label="Members" variant="panel">
          <BlockMessage
            kind="error"
            icon={false}
            action={{ label: 'Retry', onClick: () => undefined }}
          >
            Couldn’t load this block.
          </BlockMessage>
        </Block>
      </div>
    </div>
  </div>
));
