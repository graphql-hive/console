import { useState, type ReactElement } from 'react';
import { Sheet } from '../../../components/floating/sheet/sheet';
import { TokenForm } from '../../../components/forms/token-form/token-form';
import { accessTokens } from '../../../fixtures/access-tokens';
import { sheetLabels } from '../../../fixtures/labels';
import { profileSettings, type PersonalTokenFixture } from '../../../fixtures/profile-settings';
import { usageOnlyGroups } from '../../../fixtures/use-token-form';

// The personal side of Figma's Access token management flow, on fixture data. Not components to ship.

const text = accessTokens;
const personal = profileSettings.tokens;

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
  const [groups, setGroups] = useState<readonly string[]>(usageOnlyGroups.map(group => group.id));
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
            groups: usageOnlyGroups,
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
