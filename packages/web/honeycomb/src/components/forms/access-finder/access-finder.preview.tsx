import { useState, type ReactElement } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { Button } from '@graphql-hive/honeycomb-primitives';
import { accessProjects } from '../../../fixtures/access';
import { resourcePickerLabels, accessFinderLabels as text } from '../../../fixtures/labels';
import { Stack } from '../../layouts/stack/stack';
import { AccessFinder, type AccessFinderProps } from './access-finder';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Forms/AccessFinder';

type Place = { project?: string; target?: string };

// Holds the step, the ticks and the search text, as the app would.
function Finder({ inProject }: { inProject?: string }): ReactElement {
  const start: Place = { project: inProject };
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState<Place>(start);
  const [typed, setTyped] = useState('');
  const [ticked, setTicked] = useState<readonly string[]>([]);
  const [all, setAll] = useState(false);
  const [lines, setLines] = useState<readonly string[]>([]);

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
  const thing = target
    ? (project?.parts ?? 'subgraphs').slice(0, -1)
    : project
      ? 'target'
      : 'project';
  const names = target
    ? (target.parts ?? [])
    : project
      ? project.targets.map(entry => entry.name)
      : accessProjects.map(entry => entry.name);
  const shown = names.filter(name => name.includes(typed.toLowerCase()));
  const crumb = [place.project, place.target].filter(Boolean).join(' › ');

  const list: AccessFinderProps['list'] =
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
                  label: text.all[target ? (project.parts ?? 'subgraphs') : 'targets'],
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
                ticked.includes(name) ? ticked.filter(other => other !== name) : [...ticked, name],
              );
            } else {
              go(project ? { ...place, target: name } : { project: name });
            }
          },
          labels: resourcePickerLabels,
        };

  return (
    <Stack gap={4}>
      <div>
        <AccessFinder
          trigger={<Button variant="soft">{text.finder}</Button>}
          label={text.finder}
          open={open}
          onOpenChange={next => {
            setOpen(next);
            if (!next) {
              go(start);
            }
          }}
          search={{
            label: text.find(thing),
            placeholder: text.find(thing),
            clearLabel: text.clear,
            value: typed,
            onValueChange: setTyped,
          }}
          back={
            place.target
              ? { crumb, label: text.back, onClick: () => go({ project: place.project }) }
              : place.project && !inProject
                ? { crumb, label: text.back, onClick: () => go(start) }
                : undefined
          }
          list={list}
          confirm={
            project
              ? {
                  label: text.add,
                  disabled: !all && ticked.length === 0,
                  onClick: () => {
                    setLines([...lines, `${crumb} · ${all ? `All ${thing}s` : ticked.join(', ')}`]);
                    setOpen(false);
                    go(start);
                  },
                }
              : undefined
          }
          labels={text}
        />
      </div>
      <ul>
        {lines.map(line => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </Stack>
  );
}

/**
 * Add access from the organization: pick a project, then a target, then its subgraphs.
 * storefront-api lists services, and docs-site is a monolith that stops at its targets.
 */
export const AddAccess = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Finder />
  </div>
));

/** Inside one project the finder starts at its targets, with no way back to projects. */
export const InsideAProject = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Finder inProject="graphql-hive" />
  </div>
));
