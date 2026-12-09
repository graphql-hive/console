import { useState, type ReactElement } from 'react';
import { Dialog } from '../../../components/floating/dialog/dialog';
import { Sheet } from '../../../components/floating/sheet/sheet';
import { TokenCreatedForm } from '../../../components/forms/token-form/token-created-form';
import { TokenForm, type TokenFormStep } from '../../../components/forms/token-form/token-form';
import { accessTokens } from '../../../fixtures/access-tokens';
import { sheetLabels } from '../../../fixtures/labels';
import { permissionGroupsFor } from '../../../fixtures/permission-groups';
import { tokenPermissionGroups } from '../../../fixtures/token-permissions';
import { useTokenForm, type TokenKind } from '../../../fixtures/use-token-form';

// Figma's Access token management flow on fixture data, for the screens. Not components to ship.

const text = accessTokens;

type TokenSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind?: TokenKind;
  step?: TokenFormStep;
  fails?: boolean;
  onNarrow?: () => void;
  onCreated: (name: string) => void;
};

function TokenSteps({
  onOpenChange,
  kind = 'organization',
  step,
  fails,
  onNarrow,
  onCreated,
}: TokenSheetProps): ReactElement {
  const form = useTokenForm({
    kind,
    step,
    fails,
    onNarrow,
    onCancel: () => onOpenChange(false),
    onCreated,
  });
  return <TokenForm {...form} />;
}

/** Figma's New token: one sheet, four steps, for an organization, a project or a person. */
export function TokenSheet(props: TokenSheetProps): ReactElement {
  const kind = props.kind ?? 'organization';
  return (
    <Sheet
      fill
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={text.form.title[kind]}
      description={text.form.description[kind]}
      labels={sheetLabels}
    >
      {props.open ? <TokenSteps {...props} /> : null}
    </Sheet>
  );
}

type TokenCreatedProps = {
  open: boolean;
  /** The token's name. */
  name: string;
  /** Starts with the box ticked, as Figma's "Token created, copied". */
  copied?: boolean;
  onCopy: () => void;
  onDone: () => void;
};

function TokenCreatedFields({ name, copied, onCopy, onDone }: TokenCreatedProps): ReactElement {
  const [ticked, setTicked] = useState(copied ?? false);
  return (
    <TokenCreatedForm
      token={{ label: name, value: text.created.token }}
      copied={ticked}
      onCopiedChange={setTicked}
      labels={text.created}
      onCopy={onCopy}
      onDone={onDone}
    />
  );
}

/** Figma's Token created: shown once, and closed only by Done. */
export function TokenCreatedDialog(props: TokenCreatedProps): ReactElement {
  return (
    <Dialog
      open={props.open}
      dismissible={false}
      onOpenChange={() => {}}
      title={text.created.title}
      content={props.open ? <TokenCreatedFields {...props} /> : null}
    >
      {text.created.description}
    </Dialog>
  );
}

type TokenDetailsProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  token?: { title: string; token: string; expires: string };
  onRevoke?: () => void;
};

const usageOnly = permissionGroupsFor(tokenPermissionGroups, ['usage:report'], text.form)
  .filter(group => group.on > 0)
  .map(group => ({
    ...group,
    permissions: group.permissions.filter(entry => entry.allowed),
  }));

/** Figma's Token details: a token as it was made, read only, in the sheet New token uses. */
export function TokenDetailsSheet({
  open,
  onOpenChange,
  token,
  onRevoke,
}: TokenDetailsProps): ReactElement {
  const [groups, setGroups] = useState<readonly string[]>(usageOnly.map(group => group.id));
  return (
    <Sheet
      fill
      open={open}
      onOpenChange={onOpenChange}
      title={token?.title}
      description={token ? text.details.description(token.token, text.details.created) : undefined}
      labels={sheetLabels}
    >
      {token ? (
        <TokenForm
          mode="view"
          name={{ label: text.form.name, value: token.title }}
          about={{ label: text.form.about, value: text.details.about }}
          expires={{ label: text.form.expires, value: token.expires }}
          access={{ label: text.form.access, value: text.details.access }}
          permissions={{
            label: text.form.permissions,
            groups: usageOnly,
            open: groups,
            onOpenChange: setGroups,
            help: text.details.help,
          }}
          labels={text.details}
          onClose={() => onOpenChange(false)}
          onRevoke={onRevoke}
        />
      ) : null}
    </Sheet>
  );
}

type RevokeProps = { name?: string; onClose: () => void; onConfirm: () => void };

/** Figma's Revoke confirmation. */
export function RevokeDialog({ name, onClose, onConfirm }: RevokeProps): ReactElement {
  return (
    <Dialog
      open={name !== undefined}
      alert
      onOpenChange={open => (open ? undefined : onClose())}
      title={text.revoke.title(name ?? '')}
      actions={[
        { label: text.revoke.cancel, variant: 'secondary', onClick: onClose },
        { label: text.revoke.submit, variant: 'danger', onClick: onConfirm },
      ]}
    >
      {text.revoke.body}
    </Dialog>
  );
}
