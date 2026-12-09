import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { accessTokens } from '../../../fixtures/access-tokens';
import { permissionGroupsFor } from '../../../fixtures/permission-groups';
import { tokenPermissionGroups } from '../../../fixtures/token-permissions';
import { useTokenForm, type TokenKind } from '../../../fixtures/use-token-form';
import { TokenCreatedForm } from './token-created-form';
import { TokenForm, type TokenFormStep } from './token-form';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Forms/TokenForm';

const text = accessTokens;
const steps = ['details', 'access', 'permissions', 'review'] as const;
const kinds = ['organization', 'project', 'personal'] as const;
const sheet = {
  display: 'flex',
  flexDirection: 'column',
  width: '30.75rem',
  height: '44.25rem',
} as const;

type StepValues = { step: TokenFormStep; kind: TokenKind; createFails: boolean };

function HeldSteps({ step, kind, createFails }: StepValues): ReactElement {
  const form = useTokenForm({
    kind,
    step,
    fails: createFails,
    onNarrow: () => {},
    onCancel: () => {},
    onCreated: () => {},
  });
  return <TokenForm {...form} />;
}

/**
 * `mode = edit`: New token in four steps, at the size of Figma's sheet. `kind` is where it was
 * started: a project's token has one line of access and no organization-level permissions, and a
 * personal token asks for its organization and greys out what your role lacks.
 */
export const FourSteps = createPreview({
  controls: defineControls({
    step: { type: 'radio', options: steps, default: 'details' },
    kind: { type: 'radio', options: kinds, default: 'organization' },
    createFails: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <div style={sheet}>
        <HeldSteps key={`${values.step} ${values.kind}`} {...values} />
      </div>
    </div>
  ),
});

const usageOnly = permissionGroupsFor(tokenPermissionGroups, ['usage:report'], text.form)
  .filter(group => group.on > 0)
  .map(group => ({ ...group, permissions: group.permissions.filter(entry => entry.allowed) }));

function HeldView({ canRevoke }: { canRevoke: boolean }): ReactElement {
  const [open, setOpen] = useState<readonly string[]>(['usage-reporting']);
  return (
    <TokenForm
      mode="view"
      name={{ label: text.form.name, value: 'Gateway usage reporting' }}
      about={{ label: text.form.about, value: text.details.about }}
      expires={{ label: text.form.expires, value: '1 Mar 2027' }}
      access={{ label: text.form.access, value: text.details.access }}
      permissions={{
        label: text.form.permissions,
        groups: usageOnly,
        open,
        onOpenChange: setOpen,
        help: text.details.help,
      }}
      labels={text.details}
      onClose={() => {}}
      onRevoke={canRevoke ? () => {} : undefined}
    />
  );
}

/** `mode = view`: a token as it was made. Without `onRevoke` only Close is left. */
export const View = createPreview({
  controls: defineControls({ canRevoke: { type: 'boolean', default: true } }),
  render: values => (
    <div className={foundationsStyles.page}>
      <div style={sheet}>
        <HeldView {...values} />
      </div>
    </div>
  ),
});

function HeldCreated(): ReactElement {
  const [copied, setCopied] = useState(false);
  return (
    <TokenCreatedForm
      title={text.created.title}
      description={text.created.description}
      token={{ label: 'CI publish', value: text.created.token }}
      copied={copied}
      onCopiedChange={setCopied}
      labels={text.created}
      onCopy={() => {}}
      onDone={() => {}}
    />
  );
}

/** Figma's Token created: Done waits for the box to be ticked. */
export const Created = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div style={{ width: '23.25rem' }}>
      <HeldCreated />
    </div>
  </div>
));
