import { useState } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Text } from '@graphql-hive/honeycomb-primitives';
import { navigatorLabels } from '../../../fixtures/labels';
import { usePins } from '../../../fixtures/pins';
import { docs, memberships, projectsOf } from '../../../fixtures/places';
import { ContextButton } from '../context-button/context-button';
import { Navigator, type NavigatorPlace, type NavigatorView } from './navigator';
import { foundationsStyles } from '../../../foundations/foundations.css';
import { navigatorPreviewStyles } from './navigator.preview.css';

export const nav: NavPath = 'Navigation/Navigator';

const starts: Record<string, Partial<NavigatorPlace>> = {
  organization: {},
  project: { project: 'storefront-api' },
  target: { project: 'storefront-api', target: 'production', graph: 'default' },
};

type StageProps = {
  organization: string;
  place: Partial<NavigatorPlace>;
  view?: NavigatorView;
  restricted?: boolean;
  noPins?: boolean;
};

function Stage({ view = 'places', restricted = false, noPins = false, ...start }: StageProps) {
  const [organization, setOrganization] = useState(start.organization);
  const [place, setPlace] = useState(start.place);
  const [last, setLast] = useState('Nothing chosen yet.');
  const say = (what: string) => () => setLast(what);
  const name = (at: NavigatorPlace) =>
    [at.project, at.target, at.graph].filter(Boolean).join(' / ');
  const projects = projectsOf[organization] ?? [];
  const pins = usePins(organization, noPins);
  const graphs =
    projects
      .find(project => project.name === place.project)
      ?.targets.find(target => target.name === place.target)?.graphs ?? [];

  return (
    <div className={`${foundationsStyles.page} ${navigatorPreviewStyles.stage}`}>
      <div>
        <Navigator
          labels={navigatorLabels}
          trigger={
            place.project ? (
              <ContextButton
                project={place.project}
                target={place.target}
                graph={graphs.length > 1 ? place.graph : undefined}
              />
            ) : (
              <ContextButton icon="buildings" project={organization} />
            )
          }
          defaultOpen
          defaultView={view}
          organization={organization}
          organizations={memberships}
          onOrganizationChange={next => {
            setOrganization(next);
            setPlace({});
            setLast(`Switched to ${next}`);
          }}
          onCreateOrganization={restricted ? undefined : say('Create organization')}
          projects={projects}
          current={place}
          onOpen={next => {
            setPlace(next);
            setLast(`Opened ${name(next)}`);
          }}
          onOpenOverview={next => {
            setPlace(next);
            setLast(`Opened the overview of ${name(next)}`);
          }}
          onPin={restricted ? undefined : next => setLast(`Pinned ${name(next)}`)}
          onCreateProject={restricted ? undefined : say('Create project')}
          allProjects={{ href: '#projects', onClick: say('All projects') }}
          docs={docs}
          pins={pins.navigator({
            onOpen: pin => setLast(`Opened ${pin.title}`),
            onCopyLink: pin => setLast(`Copied the link to ${pin.title}`),
          })}
          searchKeys={['⌘', 'K']}
        />
      </div>
      <Text tone="tertiary">Last action: {last}</Text>
    </div>
  );
}

export const Playground = createPreview({
  controls: defineControls({
    place: { type: 'radio', options: ['organization', 'project', 'target'], default: 'target' },
    view: { type: 'radio', options: ['places', 'orgs', 'pins'], default: 'places' },
    restricted: { type: 'boolean', default: false },
  }),
  render: values => (
    <Stage
      key={`${values.place} ${values.view}`}
      organization="acme"
      place={starts[values.place] ?? {}}
      view={values.view}
      restricted={values.restricted}
    />
  ),
});

export const NoProjects = createPreview(() => <Stage organization="acme-labs" place={{}} />);

export const Pinned = createPreview(() => (
  <Stage organization="acme" place={starts.target ?? {}} view="pins" />
));

export const NothingPinned = createPreview(() => (
  <Stage organization="acme" place={starts.target ?? {}} view="pins" noPins />
));
