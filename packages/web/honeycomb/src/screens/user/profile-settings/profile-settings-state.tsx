import { useState, type ReactElement } from 'react';
import { Dialog } from '../../../components/floating/dialog/dialog';
import { Sheet } from '../../../components/floating/sheet/sheet';
import { TokenCreatedForm } from '../../../components/forms/token-form/token-created-form';
import { TokenForm } from '../../../components/forms/token-form/token-form';
import { accessTokens } from '../../../fixtures/access-tokens';
import { sheetLabels } from '../../../fixtures/labels';
import { permissionGroupsFor } from '../../../fixtures/permission-groups';
import { profileSettings, type PersonalTokenFixture } from '../../../fixtures/profile-settings';
import { tokenPermissionGroups } from '../../../fixtures/token-permissions';

// The personal side of Figma's Access token management flow, on fixture data. Not components to ship.

const text = accessTokens;
const personal = profileSettings.tokens;

type CreatedProps = { open: boolean; name: string; onCopy: () => void; onDone: () => void };

function CreatedFields({ name, onCopy, onDone }: CreatedProps): ReactElement {
  const [ticked, setTicked] = useState(false);
  return (
    <TokenCreatedForm
      token={{ label: name, value: personal.created }}
      copied={ticked}
      onCopiedChange={setTicked}
      labels={text.created}
      onCopy={onCopy}
      onDone={onDone}
    />
  );
}

/** Figma's Token created, personal: shown once, and closed only by Done. */
export function PersonalTokenCreatedDialog(props: CreatedProps): ReactElement {
  return (
    <Dialog
      open={props.open}
      dismissible={false}
      onOpenChange={() => {}}
      title={text.created.title}
      content={props.open ? <CreatedFields {...props} /> : null}
    >
      {text.created.description}
    </Dialog>
  );
}

const usageOnly = permissionGroupsFor(tokenPermissionGroups, ['usage:report'], text.form)
  .filter(group => group.on > 0)
  .map(group => ({
    ...group,
    permissions: group.permissions.filter(entry => entry.allowed),
  }));

type DetailsProps = {
  token?: PersonalTokenFixture;
  organization: string;
  onClose: () => void;
  onRevoke?: () => void;
};

// Figma draws no details for a personal token: the organization's sheet, reworded, is a stand-in.
export function PersonalTokenDetailsSheet({
  token,
  organization,
  onClose,
  onRevoke,
}: DetailsProps): ReactElement {
  const [groups, setGroups] = useState<readonly string[]>(usageOnly.map(group => group.id));
  return (
    <Sheet
      fill
      open={token !== undefined}
      onOpenChange={open => (open ? undefined : onClose())}
      title={token?.title}
      description={token ? personal.detailsDescription(organization, token.token) : undefined}
      labels={sheetLabels}
    >
      {token ? (
        <TokenForm
          mode="view"
          name={{ label: text.form.name, value: token.title }}
          about={{ label: text.form.about, value: personal.about }}
          expires={{ label: text.form.expires, value: token.expiry }}
          access={{ label: text.form.access, value: personal.access }}
          permissions={{
            label: text.form.permissions,
            groups: usageOnly,
            open: groups,
            onOpenChange: setGroups,
            help: text.details.help,
          }}
          labels={text.details}
          onClose={onClose}
          onRevoke={onRevoke}
        />
      ) : null}
    </Sheet>
  );
}
