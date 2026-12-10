import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { coordinateUsagePanelLabels } from '../../../fixtures/coordinates';
import {
  apiSchema,
  sdlAnnotations,
  sdlField,
  sdlPanel,
  sdlSchema,
  sdlText,
} from '../../../fixtures/schema-sdl';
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
  const panel = {
    labels: coordinateUsagePanelLabels,
    empty: sdlText.empty,
    coordinate: picked
      ? {
          ...sdlPanel(picked.page, picked.field, 'federation'),
          link: { href: '#type', children: sdlText.openType },
        }
      : undefined,
  };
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
        panel={panel}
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
