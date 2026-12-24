import { useState } from 'react';
import type { RoleFormEditProps, RoleFormStep } from '../components/forms/role-form/role-form';
import { membership } from './membership';
import { permissionGroupsFor, withPermission } from './permission-groups';
import { permissionGroups, reservedRoleNames } from './role-permissions';

const text = membership.roles.form;
const everyPermission = permissionGroups.flatMap(group => group.permissions);
const always = everyPermission.filter(entry => entry.readOnly).map(entry => entry.id);
const order: readonly RoleFormStep[] = ['details', 'permissions', 'review'];

export type RoleFormStart = {
  name?: string;
  about?: string;
  allowed?: readonly string[];
  step?: RoleFormStep;
};

type Options = {
  submit: string;
  /** The save fails, to show the form's error. */
  fails?: boolean;
  onCancel: () => void;
  /** Given the role as it was filled in. Answers with why it wasn't saved, if it wasn't. */
  onSaved: (name: string, role: { about: string; allowed: readonly string[] }) => string | void;
};

/** Holds a role being made or changed, checks its name and saves it after a moment, as the app would. */
export function useRoleForm(start: RoleFormStart, options: Options): RoleFormEditProps {
  const [step, setStep] = useState<RoleFormStep>(start.step ?? 'details');
  const [name, setName] = useState(start.name ?? '');
  const [about, setAbout] = useState(start.about ?? '');
  const [allowed, setAllowed] = useState<readonly string[]>(start.allowed ?? always);
  const [open, setOpen] = useState<readonly string[]>(['organization', 'members']);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | boolean>(false);

  const trimmed = name.trim();
  const reserved = reservedRoleNames.includes(trimmed) && trimmed !== start.name;
  const nameError = !checked
    ? undefined
    : !trimmed
      ? text.nameMissing
      : reserved
        ? text.nameReserved(trimmed)
        : undefined;

  const groups = permissionGroupsFor(permissionGroups, allowed, text);

  return {
    mode: 'edit',
    step,
    name: {
      label: text.name,
      value: name,
      onValueChange: setName,
      placeholder: text.namePlaceholder,
      help: text.nameHelp,
      error: nameError,
    },
    about: {
      label: text.about,
      value: about,
      onValueChange: setAbout,
      placeholder: text.aboutPlaceholder,
    },
    permissions: {
      label: text.permissions,
      groups,
      open,
      onOpenChange: setOpen,
      help: text.permissionsHelp,
      onPermissionChange: (id, on) =>
        setAllowed(now => withPermission(permissionGroups, now, id, on)),
    },
    review: [
      { label: text.name, value: trimmed },
      { label: text.about, value: about.trim() || text.none },
      { label: text.permissions, value: text.allowed(allowed.length, everyPermission.length) },
      ...groups.map(group => ({
        label: group.title,
        value: text.groupCount(group.on, group.permissions.length),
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
      submit: options.submit,
    },
    onCancel: options.onCancel,
    onBack: () => setStep(order[order.indexOf(step) - 1] ?? 'details'),
    onNext: () => {
      if (step === 'details') {
        setChecked(true);
        if (!trimmed || reserved) {
          return;
        }
      }
      setStep(order[order.indexOf(step) + 1] ?? 'review');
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
        const refused = options.onSaved(trimmed, { about: about.trim(), allowed });
        if (refused) {
          setBusy(false);
          setFailed(refused);
        }
      }, 800);
    },
  };
}
