import { useState } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { activityFor, attentionCount } from '../../../fixtures/activity';
import { activityPanelLabels } from '../../../fixtures/labels';
import { Button } from '../../primitives/button/button';
import { Text } from '../../primitives/text/text';
import { ActivityPanel, type ActivityFilter } from './activity-panel';
import { foundationsStyles } from '../../../foundations/foundations.css';
import { activityPanelPreviewStyles } from './activity-panel.preview.css';

export const nav: NavPath = 'Navigation/ActivityPanel';

type StageProps = { state: 'populated' | 'empty' | 'loading' | 'off'; filter?: ActivityFilter };

function Stage({ state, filter: startFilter = 'all' }: StageProps) {
  const [filter, setFilter] = useState(startFilter);
  const [seen, setSeen] = useState(false);
  const [dot, setDot] = useState(true);
  const [on, setOn] = useState(state !== 'off');
  const [last, setLast] = useState('Nothing chosen yet.');
  const content = activityFor(filter, seen);
  const off = !on && (filter === 'schema' || filter === 'org');
  const blank = state === 'empty';

  return (
    <div className={`${foundationsStyles.page} ${activityPanelPreviewStyles.stage}`}>
      <div className={activityPanelPreviewStyles.end}>
        <ActivityPanel
          labels={activityPanelLabels}
          trigger={
            <Button
              iconOnly
              variant="ghost"
              size="sm"
              icon="bell"
              label={dot ? 'Activity, new entries' : 'Activity'}
              dot={dot}
            />
          }
          defaultOpen
          onOpenChange={open => {
            if (open) {
              setDot(false);
            }
          }}
          organization={blank ? 'acme-labs' : 'acme'}
          filter={filter}
          onFilterChange={setFilter}
          attention={blank ? undefined : attentionCount}
          now={blank ? [] : content.now}
          groups={
            blank
              ? []
              : off
                ? content.groups.map(group => ({
                    ...group,
                    entries: group.entries.filter(entry => entry.status),
                  }))
                : content.groups
          }
          loading={state === 'loading'}
          off={off}
          onTurnOn={() => setOn(true)}
          onOpenEntry={entry => setLast(`Opened “${entry.title}”`)}
          onMarkAllSeen={() => {
            setSeen(true);
            setLast('Marked all as seen');
          }}
          onSettings={() => setLast('Activity settings')}
          whatsNew={{ href: '#whats-new' }}
        />
      </div>
      <Text tone="tertiary">Last action: {last}</Text>
    </div>
  );
}

export const Playground = createPreview({
  controls: defineControls({
    state: {
      type: 'radio',
      options: ['populated', 'empty', 'loading', 'off'],
      default: 'populated',
    },
  }),
  render: values => (
    <Stage
      key={values.state}
      state={values.state}
      filter={values.state === 'off' ? 'schema' : 'all'}
    />
  ),
});

export const NothingNeedsAttention = createPreview(() => (
  <Stage state="empty" filter="needs attention" />
));
