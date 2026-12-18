import { useState, type ReactElement } from 'react';
import { Dialog } from '@graphql-hive/honeycomb-primitives';
import { Sheet } from '../../../components/floating/sheet/sheet';
import { TokenCreatedForm } from '../../../components/forms/token-form/token-created-form';
import { TokenForm, type TokenFormStep } from '../../../components/forms/token-form/token-form';
import { accessTokens, type TokenPlaceNames } from '../../../fixtures/access-tokens';
import { sheetLabels } from '../../../fixtures/labels';
import { permissionGroupsFor } from '../../../fixtures/permission-groups';
import { tokenPermissionGroups } from '../../../fixtures/token-permissions';
import {
  usageOnlyGroups,
  useTokenForm,
  type TokenFormFilled,
  type TokenKind,
} from '../../../fixtures/use-token-form';

// Figma's Access token management flow for the screens. Not components to ship.

const text = accessTokens;

type TokenSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The kind the page makes. Change kind can pick another of `makeable`. */
  kind?: TokenKind;
  /** The kinds this page can make: only `kind` by default. */
  makeable?: readonly TokenKind[];
  /** Where the page is, for the Kind field and the wording. */
  names?: TokenPlaceNames;
  step?: TokenFormStep;
  fails?: boolean;
  onNarrow?: () => void;
  /** The organizations a personal token can be made in. */
  organizations?: readonly string[];
  /** Given the token as filled in. Answers with why it wasn't created, if it wasn't. */
  onCreated: (name: string, token: TokenFormFilled) => string | void;
};

function TokenSteps({
  onOpenChange,
  kind = 'organization',
  onKindChange,
  makeable,
  names,
  step,
  fails,
  onNarrow,
  organizations,
  onCreated,
}: TokenSheetProps & { onKindChange: (kind: TokenKind) => void }): ReactElement {
  const form = useTokenForm({
    kind,
    onKindChange,
    makeable,
    names,
    step,
    fails,
    onNarrow,
    // A personal token started on an organization's page is made in that organization.
    organizations: organizations ?? (names ? [names.organization] : undefined),
    onCancel: () => onOpenChange(false),
    onCreated,
  });
  return <TokenForm {...form} />;
}

/**
 * Figma's New token: one sheet for every kind, started on the page's own. Four steps, or two for
 * a CDN token.
 */
export function TokenSheet(props: TokenSheetProps): ReactElement {
  const [chosen, setChosen] = useState<TokenKind | undefined>();
  // A closed sheet opens again on the page's own kind.
  if (!props.open && chosen) {
    setChosen(undefined);
  }
  const kind = chosen ?? props.kind ?? 'organization';
  const names = props.names ?? { organization: 'acme', project: 'storefront-api' };
  return (
    <Sheet
      fill
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={text.form.title[kind]}
      description={text.form.description[kind](names)}
      labels={sheetLabels}
    >
      {props.open ? <TokenSteps {...props} kind={kind} onKindChange={setChosen} /> : null}
    </Sheet>
  );
}

type TokenCreatedProps = {
  open: boolean;
  /** The token's name. */
  name: string;
  /** The token itself. An organization token by default. */
  token?: string;
  /** Starts with the box ticked, as Figma's "Token created, copied". */
  copied?: boolean;
  onCopy: () => void;
  onDone: () => void;
};

function TokenCreatedFields({
  name,
  token,
  copied,
  onCopy,
  onDone,
}: TokenCreatedProps): ReactElement {
  const [ticked, setTicked] = useState(copied ?? false);
  return (
    <TokenCreatedForm
      token={{ label: name, value: token ?? text.created.token }}
      copied={ticked}
      onCopiedChange={setTicked}
      labels={text.created}
      onCopy={onCopy}
      onDone={onDone}
    />
  );
}

/** Figma's Token created, organization and personal: shown once, and closed only by Done. */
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
  /** `created`, `about`, `access` and `permissions` are the token's own, when a screen has them. */
  token?: {
    title: string;
    token: string;
    expires?: string;
    created?: string;
    about?: string;
    access?: string;
    permissions?: readonly string[];
  };
  onRevoke?: () => void;
};

// Only the groups a token has permissions in, each with what it was given.
const grantedGroups = (permissions: readonly string[]) =>
  permissionGroupsFor(tokenPermissionGroups, permissions, text.form)
    .filter(group => group.on > 0)
    .map(group => ({ ...group, permissions: group.permissions.filter(entry => entry.allowed) }));

/** Figma's Token details: a token as it was made, read only, in the sheet New token uses. */
export function TokenDetailsSheet({
  open,
  onOpenChange,
  token,
  onRevoke,
}: TokenDetailsProps): ReactElement {
  const granted = token?.permissions ? grantedGroups(token.permissions) : usageOnlyGroups;
  const [closed, setClosed] = useState<readonly string[]>([]);
  const groups = granted.map(group => group.id).filter(id => !closed.includes(id));
  const setGroups = (open: readonly string[]) =>
    setClosed(granted.map(group => group.id).filter(id => !open.includes(id)));
  return (
    <Sheet
      fill
      open={open}
      onOpenChange={onOpenChange}
      title={token?.title}
      description={
        token
          ? text.details.description(token.token, token.created ?? text.details.created)
          : undefined
      }
      labels={sheetLabels}
    >
      {token ? (
        <TokenForm
          mode="view"
          name={{ label: text.form.name, value: token.title }}
          about={{
            label: text.form.about,
            value: token.permissions ? (token.about ?? text.form.none) : text.details.about,
          }}
          expires={{ label: text.form.expires, value: token.expires ?? text.form.none }}
          access={{ label: text.form.access, value: token.access ?? text.details.access }}
          permissions={{
            label: text.form.permissions,
            groups: granted,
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
