import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  apiSchema,
  sdlAnnotations,
  sdlField,
  sdlSchema,
  sdlText,
  sdlUsage,
} from '../../../fixtures/schema-sdl';
import { coordinateUsageLabels } from '../../../fixtures/schema-types';
import { SchemaSdl } from './schema-sdl';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Blocks/SchemaSdl';

const states = ['default', 'loading', 'no composed schema', 'couldn’t load'] as const;

type StageProps = { state: (typeof states)[number] };

const shown = sdlSchema(apiSchema, 'federation');
const annotations = sdlAnnotations(shown.types);

function Stage({ state }: StageProps): ReactElement {
  const [selected, setSelected] = useState<string | undefined>('User.fullName');
  const picked = sdlField(shown.types, selected);
  const tray = picked ? sdlUsage(picked.page, picked.field, 'federation') : undefined;
  const usage = tray
    ? {
        labels: tray.labels,
        headline: tray.headline,
        summary: tray.summary,
        stats: tray.stats,
        requestsChart: tray.requestsChart,
        clients: tray.clients,
        publishedBy: tray.publishedBy,
        link: { href: '#type', children: sdlText.openType },
        operations: tray.rows ? { rows: tray.rows } : undefined,
      }
    : { labels: coordinateUsageLabels(''), empty: sdlText.empty };
  return (
    <div className={foundationsStyles.page}>
      <SchemaSdl
        sdl={state === 'loading' ? '' : shown.sdl}
        loading={state === 'loading'}
        annotations={annotations}
        annotationLabel={sdlText.requests}
        selected={selected}
        onSelect={setSelected}
        status={shown.status}
        usage={usage}
        empty={
          state === 'no composed schema'
            ? {
                icon: 'cube',
                title: sdlText.notComposed.emptyTitle,
                body: sdlText.notComposed.emptyBody('federation'),
              }
            : state === 'couldn’t load'
              ? {
                  icon: 'warning',
                  title: sdlText.failed.title,
                  body: sdlText.failed.body,
                  action: { label: sdlText.failed.retry, onClick: () => undefined },
                }
              : undefined
        }
      />
    </div>
  );
}

/**
 * The SDL view's body: Apiary's viewer with requests beside each field, and the selected field's
 * usage in the tray. Select a line to change the tray.
 */
export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
  }),
  render: values => <Stage key={values.state} state={values.state} />,
});
