import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import type { EditorDiagnostic } from '@graphql-hive/apiary/components';
import { Banner, ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import { BaseSchemaEditor } from '../../../components/blocks/schema/base-schema-editor';
import { MarginNote } from '../../../components/layouts/margin-note/margin-note';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageArticle } from '../../../components/layouts/page/page';
import { baseSchema, baseSchemaSdl } from '../../../fixtures/base-schema';
import { toastLabels } from '../../../fixtures/labels';
import { send, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import {
  BaseSchemaDocument,
  UpdateBaseSchemaDocument,
} from '../../../fixtures/queries/base-schema';
import { FixtureShell, useScreenPlace } from '../../fixture-shell';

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

// The states that open on text nobody saved: theirs is drawn, and sits over the drawn saved text.
const drawnText = (state: Props['state']): string | undefined =>
  state === 'empty'
    ? ''
    : state === 'syntax error'
      ? baseSchemaSdl.syntaxError
      : state === 'unknown type'
        ? baseSchemaSdl.unknownType
        : state === 'unsaved' || state === 'saving' || state === 'couldn’t save'
          ? baseSchemaSdl.unsaved
          : undefined;

function BaseSchema({ state }: Props): ReactElement {
  const toasts = useToast();
  const [retried, setRetried] = useState(false);
  const loading = state === 'loading';
  const { organization, project, target: placed, shell } = useScreenPlace('target');
  const selector = { organizationSlug: organization, projectSlug: project, targetSlug: placed };
  const target = useAnswer(BaseSchemaDocument, selector)?.organizationBySlug?.projectBySlug
    ?.targetBySlug;
  const failed = (state === 'couldn’t load' && !retried) || !target;
  const viewOnly = state === 'view only' || target?.viewerCanModifySettings === false;

  const drawn = drawnText(state);
  const [saved, setSaved] = useState(
    drawn === undefined ? (target?.baseSchema ?? '') : state === 'empty' ? '' : baseSchemaSdl.saved,
  );
  const [value, setValue] = useState(() => drawn ?? saved);
  // Also what nectar holds, so Reset and a save made elsewhere show.
  const at = `${organization}/${project}/${placed}/${target?.baseSchema ?? ''}`;
  const [shown, setShown] = useState(at);
  if (shown !== at) {
    setShown(at);
    if (drawn === undefined) {
      setSaved(target?.baseSchema ?? '');
      setValue(target?.baseSchema ?? '');
    }
  }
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
    window.setTimeout(() => {
      setBusy(false);
      if (state === 'couldn’t save') {
        toasts.add({ tone: 'danger', title: text.failedSave });
        return;
      }
      const refused = send(UpdateBaseSchemaDocument, { input: { ...selector, newBase: value } });
      if (refused) {
        toasts.add({ tone: 'danger', title: refused });
        return;
      }
      setSaved(value);
      toasts.add({ tone: 'success', title: text.done });
    }, 700);
  };

  return (
    <FixtureShell scope="target" startOn={{ section: 'Schema' }} {...shell}>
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

function TargetBaseSchema(props: Props): ReactElement {
  return (
    <ToastProvider labels={toastLabels}>
      <BaseSchema {...props} />
    </ToastProvider>
  );
}

/**
 * Figma's Screen / Base schema, on Page / Article: the SDL a Monolith or Stitching target merges
 * into what is published, in Apiary's editor. The problems under the lines are the editor's own,
 * and Save follows them: off for an error, on for a warning. The saved text is the target's in
 * nectar, and Save sends it there. The states that open on unsaved or broken text draw their own.
 */
export const BaseSchemaScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: states, default: 'default' },
    ...sessionControls,
  }),
  render: ({ viewAs, reset, ...values }) => (
    <Session viewAs={viewAs} reset={reset}>
      <TargetBaseSchema key={`${values.state} ${viewAs} ${reset}`} {...values} />
    </Session>
  ),
});
