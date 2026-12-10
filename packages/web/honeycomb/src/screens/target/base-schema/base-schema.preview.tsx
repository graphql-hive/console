import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import type { EditorDiagnostic } from '@graphql-hive/apiary/components';
import { Banner } from '@graphql-hive/honeycomb-primitives';
import { BaseSchemaEditor } from '../../../components/blocks/schema/base-schema-editor';
import { ToastProvider, useToast } from '../../../components/floating/toast/toast';
import { MarginNote } from '../../../components/layouts/margin-note/margin-note';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageArticle } from '../../../components/layouts/page/page';
import { baseSchema, baseSchemaSdl } from '../../../fixtures/base-schema';
import { toastLabels } from '../../../fixtures/labels';
import { FixtureShell } from '../../fixture-shell';

export const nav: NavPath = 'Screens/Target/BaseSchema';

const states = [
  'default',
  'unsaved',
  'syntax error',
  'unknown type',
  'empty',
  'view only',
  'saving',
  'couldn’t save',
  'loading',
  'couldn’t load',
] as const;

type Props = { state: (typeof states)[number] };

const text = baseSchema;

const startText = (state: Props['state']): string =>
  state === 'empty'
    ? ''
    : state === 'syntax error'
      ? baseSchemaSdl.syntaxError
      : state === 'unknown type'
        ? baseSchemaSdl.unknownType
        : state === 'unsaved' || state === 'saving' || state === 'couldn’t save'
          ? baseSchemaSdl.unsaved
          : baseSchemaSdl.saved;

export function BaseSchema({ state }: Props): ReactElement {
  const toasts = useToast();
  const [retried, setRetried] = useState(false);
  const loading = state === 'loading';
  const failed = state === 'couldn’t load' && !retried;
  const viewOnly = state === 'view only';

  const [saved, setSaved] = useState(state === 'empty' ? '' : baseSchemaSdl.saved);
  const [value, setValue] = useState(() => startText(state));
  const [checked, setChecked] = useState<{
    text: string;
    diagnostics: readonly EditorDiagnostic[];
  }>();
  const [busy, setBusy] = useState(state === 'saving');

  // A check waits for a pause in typing, so its result only counts for the text it read.
  const problems = checked?.text === value ? checked.diagnostics : [];
  const errors = problems.filter(problem => problem.severity === 'error').length;
  const warnings = problems.length - errors;
  const dirty = value !== saved;

  const save = () => {
    setBusy(true);
    // Nothing is sent: the save ends after a moment.
    window.setTimeout(() => {
      setBusy(false);
      if (state === 'couldn’t save') {
        toasts.add({ tone: 'danger', title: text.failedSave });
        return;
      }
      setSaved(value);
      toasts.add({ tone: 'success', title: text.done });
    }, 700);
  };

  return (
    <FixtureShell scope="target" startOn={{ section: 'Schema' }}>
      {({ toolbar }) => (
        <PageArticle
          toolbar={toolbar}
          head={
            <>
              <PageHead
                titleKind="name"
                overline={text.overline}
                title={text.title}
                lede={text.lede}
              />
              {failed ? (
                // Figma draws no failed load.
                <Banner
                  tone="danger"
                  action={{ label: text.retry, onClick: () => setRetried(true) }}
                >
                  {text.failed}
                </Banner>
              ) : null}
              {viewOnly ? <Banner tone="info">{text.viewOnly}</Banner> : null}
            </>
          }
          notes={text.notes.map(note => (
            <MarginNote
              key={note.title}
              tone="neutral"
              title={note.title}
              link={note.link ? { ...note.link, target: '_blank', rel: 'noreferrer' } : undefined}
            >
              {note.body}
            </MarginNote>
          ))}
        >
          {failed ? null : (
            <BaseSchemaEditor
              value={value}
              onValueChange={setValue}
              onDiagnostics={(diagnostics, read) => setChecked({ text: read, diagnostics })}
              readOnly={viewOnly || busy}
              loading={loading}
              save={
                viewOnly
                  ? undefined
                  : { label: text.save, onClick: save, disabled: !dirty || errors > 0 || busy }
              }
              reset={
                dirty
                  ? { label: text.reset, onClick: () => setValue(saved), disabled: busy }
                  : undefined
              }
              status={
                busy
                  ? text.status.saving
                  : !dirty
                    ? text.status.saved
                    : errors > 0
                      ? text.status.errors(errors)
                      : warnings > 0
                        ? text.status.warnings(warnings)
                        : text.status.unsaved
              }
              labels={text.editor}
            />
          )}
        </PageArticle>
      )}
    </FixtureShell>
  );
}

export function TargetBaseSchema(props: Props): ReactElement {
  return (
    <ToastProvider labels={toastLabels}>
      <BaseSchema {...props} />
    </ToastProvider>
  );
}

/**
 * Figma's Screen / Base schema, on Page / Article: the SDL a Monolith or Stitching target merges
 * into what is published, in Apiary's editor. The problems under the lines are the editor's own,
 * and Save follows them: off for an error, on for a warning. Nothing is sent: a save ends after a
 * moment.
 */
export const BaseSchemaScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: states, default: 'default' },
  }),
  render: values => <TargetBaseSchema key={values.state} {...values} />,
});
