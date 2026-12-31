import { useState } from 'react';
import type { AccessFinderProps } from '../components/forms/access-finder/access-finder';
import type { AccessGrant } from '../components/forms/access-list/access-list';
import { accessProjects } from './access';
import { resourcePickerLabels, accessFinderLabels as text } from './labels';

type Place = { project?: string; target?: string };

/** Holds an AccessFinder's step, ticks and search text, as the app would, and hands back a line. */
export function useAccessFinder(
  onAdd: (grant: AccessGrant) => void,
): Omit<AccessFinderProps, 'trigger'> {
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState<Place>({});
  const [typed, setTyped] = useState('');
  const [ticked, setTicked] = useState<readonly string[]>([]);
  const [all, setAll] = useState(false);

  const go = (next: Place) => {
    setPlace(next);
    setTyped('');
    setTicked([]);
    setAll(false);
  };

  const project = accessProjects.find(entry => entry.name === place.project);
  const target = project?.targets.find(entry => entry.name === place.target);
  // A monolith stops at its targets, so they are ticked instead of opened.
  const last = project !== undefined && (target !== undefined || !project.parts);
  const parts = project?.parts ?? 'subgraphs';
  const thing = target ? parts.slice(0, -1) : project ? 'target' : 'project';
  const names = target
    ? (target.parts ?? [])
    : project
      ? project.targets.map(entry => entry.name)
      : accessProjects.map(entry => entry.name);
  const shown = names.filter(name => name.includes(typed.toLowerCase()));
  const crumb = [place.project, place.target].filter(Boolean).join(' › ');

  return {
    label: text.finder,
    open,
    onOpenChange: next => {
      setOpen(next);
      if (!next) {
        go({});
      }
    },
    search: {
      label: text.find(thing),
      placeholder: text.find(thing),
      clearLabel: text.clear,
      value: typed,
      onValueChange: setTyped,
    },
    back: place.target
      ? { crumb, label: text.back, onClick: () => go({ project: place.project }) }
      : place.project
        ? { crumb, label: text.back, onClick: () => go({}) }
        : undefined,
    list:
      shown.length === 0
        ? {
            state: 'message',
            title: `${thing}s`,
            message: text.none(thing, typed),
            labels: resourcePickerLabels,
          }
        : {
            title: `${thing}s`,
            count: last ? (all ? 'All' : `${ticked.length} of ${names.length}`) : undefined,
            all:
              project && !typed
                ? {
                    label: text.all[target ? parts : 'targets'],
                    checked: all,
                    onCheckedChange: setAll,
                  }
                : undefined,
            rows: shown.map(name =>
              last
                ? { id: name, label: name, checked: ticked.includes(name) }
                : { id: name, label: name, opens: true },
            ),
            onRowChoose: name => {
              if (last) {
                setTicked(
                  ticked.includes(name)
                    ? ticked.filter(other => other !== name)
                    : [...ticked, name],
                );
              } else {
                go(project ? { ...place, target: name } : { project: name });
              }
            },
            labels: resourcePickerLabels,
          },
    confirm: project
      ? {
          label: text.add,
          disabled: !all && ticked.length === 0,
          onClick: () => {
            onAdd({
              id: `${crumb} ${all ? 'all' : ticked.join(' ')}`,
              path: crumb,
              scope: all ? `All ${target ? parts : 'targets'}` : ticked.join(', '),
            });
            setOpen(false);
            go({});
          },
        }
      : undefined,
    labels: text,
  };
}
