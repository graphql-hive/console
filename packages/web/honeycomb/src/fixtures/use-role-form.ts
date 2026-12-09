import { useState } from 'react';
import type { RoleFormEditProps, RoleFormStep } from '../components/forms/role-form/role-form';
import { membership } from './membership';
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
  onSaved: (name: string) => void;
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
  const [failed, setFailed] = useState(false);

  const trimmed = name.trim();
  const reserved = reservedRoleNames.includes(trimmed) && trimmed !== start.name;
  const nameError = !checked
    ? undefined
    : !trimmed
      ? text.nameMissing
      : reserved
        ? text.nameReserved(trimmed)
        : undefined;

  const groups = permissionGroups.map(group => {
    const on = group.permissions.filter(entry => allowed.includes(entry.id)).length;
    return {
      id: group.id,
      title: group.title,
      count: text.groupCount(on, group.permissions.length),
      meta: text.allowed(on, group.permissions.length),
      permissions: group.permissions.map(entry => {
        const needs =
          entry.dependsOn && !allowed.includes(entry.dependsOn)
            ? everyPermission.find(other => other.id === entry.dependsOn)
            : undefined;
        return {
          id: entry.id,
          title: entry.title,
          description: entry.description,
          allowed: allowed.includes(entry.id),
          disabled: entry.readOnly || entry.locked || needs !== undefined,
          reason: needs ? text.needs(needs.title) : undefined,
        };
      }),
    };
  });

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
        setAllowed(now =>
          on
            ? [...now, id]
            : // What needs this one goes off with it.
              now.filter(
                other =>
                  other !== id &&
                  everyPermission.find(entry => entry.id === other)?.dependsOn !== id,
              ),
        ),
    },
    review: [
      { label: text.name, value: trimmed },
      { label: text.about, value: about.trim() || text.none },
      { label: text.permissions, value: text.allowed(allowed.length, everyPermission.length) },
      ...groups.map(group => ({ label: group.title, value: group.count })),
    ],
    error: failed ? text.failed : undefined,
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
        options.onSaved(trimmed);
      }, 800);
    },
  };
}
