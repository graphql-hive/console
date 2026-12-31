import { useState } from 'react';
import type { AccessGrant } from '../components/forms/access-list/access-list';
import type { AccessScope } from '../components/forms/role-access/role-access-fields';
import type { TokenFormEditProps, TokenFormStep } from '../components/forms/token-form/token-form';
import { accessTokens, type TokenPlaceNames } from './access-tokens';
import { accessListLabels, selectedAccess } from './membership';
import { permissionGroupsFor, withPermission } from './permission-groups';
import {
  lockedForPersonal,
  organizationLevelGroups,
  tokenExpiryOptions,
  tokenPermissionGroups,
} from './token-permissions';
import { useAccessFinder } from './use-access-finder';

/** A token that can only report usage, as the details sheets show it: the granted permissions alone. */
export const usageOnlyGroups = permissionGroupsFor(
  tokenPermissionGroups,
  ['usage:report'],
  accessTokens.form,
)
  .filter(group => group.on > 0)
  .map(group => ({ ...group, permissions: group.permissions.filter(entry => entry.allowed) }));

const text = accessTokens.form;
const order: readonly TokenFormStep[] = ['details', 'access', 'permissions', 'review'];
const cdnOrder: readonly TokenFormStep[] = ['details', 'review'];

export type TokenKind = 'organization' | 'project' | 'personal' | 'cdn';

export const tokenKinds: readonly TokenKind[] = ['organization', 'project', 'personal', 'cdn'];

type Options = {
  /** The kind being made. The sheet holds it, so its title follows Change kind. */
  kind: TokenKind;
  /** Change kind picked another. Without it the form has no Kind field. */
  onKindChange?: (kind: TokenKind) => void;
  /** The kinds this page can make. The others are offered turned off. */
  makeable?: readonly TokenKind[];
  /** Where the sheet was opened, for the preset kind and the wording. */
  names?: TokenPlaceNames;
  step?: TokenFormStep;
  /** Creating fails, to show the form's error. */
  fails?: boolean;
  /** The project line's pencil was chosen. */
  onNarrow?: () => void;
  /** The organizations a personal token can be made in, when a screen has the person's own. */
  organizations?: readonly string[];
  onCancel: () => void;
  /** Given the token as it was filled in. Answers with why it wasn't created, if it wasn't. */
  onCreated: (name: string, token: TokenFormFilled) => string | void;
};

export type TokenFormFilled = {
  kind: TokenKind;
  /** The organization picked for a personal token. */
  organization: string;
  name: string;
  about: string;
  expires: string;
  access: AccessScope;
  grants: readonly AccessGrant[];
  allowed: readonly string[];
};

/** Holds a token being made, checks its name and creates it after a moment, as the app would. */
export function useTokenForm(options: Options): TokenFormEditProps {
  const { kind } = options;
  const names = options.names ?? {
    organization: 'acme',
    project: 'storefront-api',
    target: 'production',
  };
  const project = names.project ?? 'storefront-api';
  const cdn = kind === 'cdn';
  const steps = cdn ? cdnOrder : order;
  const offered = tokenPermissionGroups
    .filter(group => kind !== 'project' || !organizationLevelGroups.includes(group.id))
    .map(group =>
      kind === 'personal'
        ? {
            ...group,
            permissions: group.permissions.map(entry => ({
              ...entry,
              locked: lockedForPersonal.includes(entry.id),
            })),
          }
        : group,
    );
  const total = offered.flatMap(group => group.permissions).length;

  const [step, setStep] = useState<TokenFormStep>(
    options.step && steps.includes(options.step) ? options.step : 'details',
  );
  const [choosing, setChoosing] = useState(false);
  const [organization, setOrganization] = useState(options.organizations?.[0] ?? 'acme');
  const [name, setName] = useState(options.step && options.step !== 'details' ? 'CI publish' : '');
  const [about, setAbout] = useState('');
  const [expires, setExpires] = useState('never');
  const [access, setAccess] = useState<AccessScope>('selected');
  const [grants, setGrants] = useState<readonly AccessGrant[]>(selectedAccess);
  const [allowed, setAllowed] = useState<readonly string[]>(['usage:report']);
  const [open, setOpen] = useState<readonly string[]>(['usage-reporting']);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | boolean>(false);
  const finder = useAccessFinder(grant =>
    setGrants(now => [...now.filter(other => other.id !== grant.id), grant]),
  );

  const trimmed = name.trim();
  const groups = permissionGroupsFor(offered, allowed, text);
  const inProject = kind === 'project';

  const words = text.kind;
  const where = (entry: TokenKind) =>
    entry === 'organization'
      ? names.organization
      : entry === 'project'
        ? project
        : entry === 'cdn'
          ? names.target
          : undefined;
  const makeable = options.makeable ?? [kind];
  const { onKindChange } = options;

  return {
    mode: 'edit',
    steps,
    step,
    kind: onKindChange
      ? {
          label: words.label,
          mode: choosing ? 'choose' : 'preset',
          value: kind,
          onValueChange: next => onKindChange(next as TokenKind),
          options: tokenKinds.map(entry => ({
            value: entry,
            label: words.names[entry],
            description: makeable.includes(entry) ? words.uses[entry] : words.elsewhere[entry],
            disabled: !makeable.includes(entry),
          })),
          presetLabel: where(kind)
            ? words.inPlace(words.names[kind], where(kind) ?? '')
            : undefined,
          help: words.help,
          onChange: () => setChoosing(true),
          labels: { change: words.change },
        }
      : undefined,
    organization:
      kind === 'personal'
        ? {
            label: text.organization,
            value: organization,
            onValueChange: setOrganization,
            options: options.organizations?.map(name => ({ value: name, label: name })) ?? [
              { value: 'acme', label: 'acme' },
              { value: 'demo-federation', label: 'demo-federation' },
            ],
            help: text.organizationHelp,
          }
        : undefined,
    name: {
      label: text.name,
      value: name,
      onValueChange: setName,
      placeholder: text.namePlaceholder[kind],
      error: checked && !trimmed ? text.nameMissing : undefined,
    },
    about: cdn
      ? undefined
      : {
          label: text.about,
          value: about,
          onValueChange: setAbout,
          placeholder: text.aboutPlaceholder,
        },
    expires: cdn
      ? undefined
      : {
          label: text.expires,
          value: expires,
          onValueChange: setExpires,
          options: tokenExpiryOptions,
        },
    access: cdn
      ? undefined
      : inProject
        ? {
            label: text.access,
            value: 'selected',
            onValueChange: () => {},
            help: text.accessHelp.project(project),
            list: {
              items: [{ id: project, path: project, scope: 'All targets' }],
              onEdit: options.onNarrow,
              labels: accessListLabels,
            },
          }
        : {
            label: text.access,
            value: access,
            onValueChange: setAccess,
            options: text.accessOptions,
            help: text.accessHelp[access],
            list: {
              items: grants,
              onEdit: () => finder.onOpenChange(true),
              onRemove: id => setGrants(now => now.filter(grant => grant.id !== id)),
              finder,
              labels: accessListLabels,
            },
          },
    permissions: cdn
      ? undefined
      : {
          label: text.permissions,
          groups,
          open,
          onOpenChange: setOpen,
          help: text.permissionsHelp[kind],
          onPermissionChange: (id, on) => setAllowed(now => withPermission(offered, now, id, on)),
        },
    review: cdn
      ? [
          { label: words.label, value: words.names.cdn },
          { label: text.target, value: names.target },
          { label: text.name, value: trimmed },
          { label: text.access, value: text.cdnAccess },
          { label: text.expires, value: text.neverExpires },
        ]
      : [
          { label: text.name, value: trimmed },
          { label: text.about, value: about.trim() || text.none },
          {
            label: text.expires,
            value: tokenExpiryOptions.find(option => option.value === expires)?.label,
          },
          {
            label: text.access,
            value: inProject ? `${project}, all targets` : text.accessOptions[access],
          },
          { label: text.permissions, value: text.allowed(allowed.length, total) },
          // One line per group with something allowed, naming what.
          ...groups
            .filter(group => group.on > 0)
            .map(group => ({
              label: group.title,
              value: group.permissions
                .filter(entry => entry.allowed)
                .map(entry => entry.title)
                .join(', '),
            })),
        ],
    error: typeof failed === 'string' ? failed : failed ? text.failed : undefined,
    busy,
    labels: {
      progress: text.progress,
      steps: text.steps,
      cancel: text.cancel,
      back: text.back,
      next: text.next,
      submit: cdn ? text.submitCdn : text.submit,
    },
    onCancel: options.onCancel,
    onBack: () => setStep(steps[steps.indexOf(step) - 1] ?? 'details'),
    onNext: () => {
      if (step === 'details') {
        setChecked(true);
        if (!trimmed) {
          return;
        }
      }
      setStep(steps[steps.indexOf(step) + 1] ?? 'review');
    },
    onSubmit: () => {
      setBusy(true);
      setFailed(false);
      setTimeout(() => {
        if (options.fails) {
          setBusy(false);
          setFailed(true);
          return;
        }
        const refused = options.onCreated(trimmed, {
          kind,
          organization,
          name: trimmed,
          about: about.trim(),
          expires,
          access: inProject ? 'selected' : access,
          grants,
          allowed,
        });
        if (refused) {
          setBusy(false);
          setFailed(refused);
        }
      }, 800);
    },
  };
}
