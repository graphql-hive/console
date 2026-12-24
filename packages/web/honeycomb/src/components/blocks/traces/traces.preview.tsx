import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  traceClosedAtFirst,
  traceLegend,
  tracePages,
  tracePageText,
  traceResourceAttributes,
  traceSpan,
  traceSpans,
  traceTicks,
  type TracePageKey,
} from '../../../fixtures/trace-pages';
import { SpanAttributes } from './span-attributes';
import { TraceError } from './trace-error';
import { TraceTimeline } from './trace-timeline';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/Traces';

const text = tracePageText;
const traces = { default: 'failed', 'no-errors': 'ok', long: 'long' } as const;

function Timeline({
  trace,
  selectable,
}: {
  trace: TracePageKey;
  selectable: boolean;
}): ReactElement {
  const [closed, setClosed] = useState(() => traceClosedAtFirst(trace));
  const [selected, setSelected] = useState<string>();
  const spans = traceSpans(trace, closed);
  const page = tracePages[trace];
  return (
    <TraceTimeline
      spans={spans}
      ticks={traceTicks(trace)}
      selected={selected}
      onSelect={selectable ? setSelected : undefined}
      onToggle={id =>
        setClosed(closed.includes(id) ? closed.filter(other => other !== id) : [...closed, id])
      }
      legend={traceLegend(trace)}
      more={
        closed.length > 0
          ? {
              text: text.timeline.shown(spans.length, page.spans),
              action: { label: text.timeline.expandAll, onClick: () => setClosed([]) },
            }
          : undefined
      }
      labels={text.timeline}
    />
  );
}

/**
 * Figma's TraceTimeline, with its SpanRow rows. Press a row to select it and a caret to close what
 * is under it. The long trace starts with its subgraph calls closed.
 */
export const Timelines = createPreview({
  controls: defineControls({
    trace: { type: 'radio', options: ['default', 'no-errors', 'long'], default: 'default' },
    selectable: { type: 'boolean', default: true },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.width.l}>
        <Timeline key={values.trace} trace={traces[values.trace]} selectable={values.selectable} />
      </div>
    </div>
  ),
});

/** Figma's TraceError, and a span's attributes as SpanAttribute rows. */
export const ErrorAndAttributes = createPreview({
  controls: defineControls({
    stack: { type: 'boolean', default: true },
  }),
  render: values => {
    const [{ id: _id, ...error }] = tracePages.failed.errors;
    return (
      <div className={blockPreviewStyles.page}>
        <div className={blockPreviewStyles.stack}>
          <div className={blockPreviewStyles.width.l}>
            <TraceError {...error} stack={values.stack ? error.stack : undefined} />
          </div>
          <div className={blockPreviewStyles.width.s}>
            <SpanAttributes
              attributes={traceSpan('failed', '0.0.3.3')?.attributes ?? traceResourceAttributes}
              labels={{ title: text.attributes }}
            />
          </div>
        </div>
      </div>
    );
  },
});
