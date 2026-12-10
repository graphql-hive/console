import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  compositionMethod,
  compositionPage,
  compositionTargets,
  compositionTargetsLabels,
  compositionVersions,
  localCompositionRows,
  localCompositionText,
} from '../../../fixtures/composition';
import { CompositionMethod, type CompositionMethodProps } from './composition-method';
import { CompositionTargets } from './composition-targets';
import { CompositionVersion } from './composition-version';
import { LocalComposition } from './local-composition';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/Composition';

const method = compositionMethod;
const text = compositionPage;
const noop = () => {};

const endpoint = {
  label: method.endpoint.label,
  help: method.endpoint.help,
  placeholder: method.endpoint.placeholder,
};
const secret = { label: method.secret.label, help: method.secret.help };
const saved = { ...endpoint, value: method.endpoint.value, onValueChange: noop };
const save = { label: method.save, onClick: noop };
const runTest = { label: method.runTest, onClick: noop };
const useNative = { label: method.use('Native'), onClick: noop };
const docs = { href: '#docs', children: method.link };

type Shown = Omit<
  CompositionMethodProps,
  'labels' | 'options' | 'viewing' | 'onViewingChange' | 'inUse'
> & { inUse: string; viewing: string };

const check = (name: keyof typeof method.check): Shown => ({
  inUse: 'legacy',
  viewing: 'native',
  description: method.description.native,
  action: useNative,
  status: method.check[name],
  secondaryAction: method.check[name].action
    ? { label: method.check[name].action, onClick: noop }
    : undefined,
  link: docs,
});

// Figma's frames of the block, by the name of each.
const methods = {
  Native: { inUse: 'native', viewing: 'native', description: method.description.native },
  External: {
    inUse: 'external',
    viewing: 'external',
    description: method.description.external,
    endpoint: saved,
    secret: { ...secret, value: '', onValueChange: noop },
    action: save,
    status: method.test.available,
    secondaryAction: runTest,
  },
  'Legacy v1': { inUse: 'legacy', viewing: 'legacy', description: method.description.legacy },
  'External, view only': {
    inUse: 'external',
    viewing: 'external',
    description: method.description.external,
    endpoint: { ...endpoint, value: method.endpoint.value },
  },
  'External, test running': {
    inUse: 'external',
    viewing: 'external',
    description: method.description.external,
    endpoint: saved,
    secret: { ...secret, value: '', onValueChange: noop },
    action: save,
    status: method.test.testing,
    secondaryAction: { ...runTest, disabled: true },
  },
  'External, test failed': {
    inUse: 'external',
    viewing: 'external',
    description: method.description.external,
    endpoint: saved,
    secret: { ...secret, value: '', onValueChange: noop },
    action: save,
    status: method.test.failed,
    secondaryAction: runTest,
    error: method.testError,
  },
  'looking at External': {
    inUse: 'native',
    viewing: 'external',
    description: method.looking.external('Native'),
    endpoint: { ...endpoint, value: '', onValueChange: noop },
    secret: {
      label: method.secret.label,
      help: method.secret.newHelp,
      placeholder: method.secret.placeholder,
      value: '',
      onValueChange: noop,
    },
    action: { label: method.use('External'), onClick: noop },
  },
  'External, invalid': {
    inUse: 'native',
    viewing: 'external',
    description: method.looking.external('Native'),
    endpoint: {
      ...endpoint,
      value: 'compose.acme.dev',
      error: method.endpoint.invalid,
      onValueChange: noop,
    },
    secret: {
      label: method.secret.label,
      value: 'x',
      error: method.secret.short,
      onValueChange: noop,
    },
    action: { label: method.use('External'), onClick: noop },
  },
  'looking at Legacy v1': {
    inUse: 'native',
    viewing: 'legacy',
    description: method.looking.legacy('Native'),
    action: { label: method.use('Legacy v1'), variant: 'danger', onClick: noop },
  },
  'looking at Native': check('compatible'),
  'Native, not compatible': check('not compatible'),
  'Native, checking': check('checking'),
  'Native, nothing to check': check('nothing to check'),
  'Native, check failed': check('failed'),
  'view only': {
    inUse: 'native',
    viewing: 'legacy',
    description: method.looking.legacy('Native'),
    action: {
      label: method.use('Legacy v1'),
      variant: 'danger',
      disabledReason: text.noPermission.project,
      onClick: noop,
    },
  },
  loading: { inUse: 'native', viewing: 'native', description: '', state: 'loading' },
} satisfies Record<string, Shown>;

const methodNames = Object.keys(methods) as (keyof typeof methods)[];

/** Figma's CompositionMethod, in each of its drawn frames. The segments don't switch here. */
export const Method = createPreview({
  controls: defineControls({
    view: { type: 'select', options: methodNames, default: 'Native' },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <CompositionMethod
        labels={method.labels}
        options={method.options}
        onViewingChange={noop}
        {...methods[values.view]}
      />
    </div>
  ),
});

const versionStates = ['current', 'next', 'view only', 'legacy v1', 'external', 'loading'] as const;

/** Figma's CompositionVersion. */
export const Version = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: versionStates, default: 'current' },
  }),
  render: ({ state }) => {
    const version = compositionVersions[state === 'current' ? 'current' : 'next'];
    return (
      <div className={blockPreviewStyles.page}>
        <CompositionVersion
          state={state === 'loading' ? 'loading' : 'default'}
          label={text.version.title}
          message={
            state === 'legacy v1'
              ? text.version.legacy
              : state === 'external'
                ? text.version.external
                : undefined
          }
          version={
            state === 'current' || state === 'next' || state === 'view only'
              ? {
                  label: text.version.projectDefault,
                  ...version,
                  disabledReason: state === 'view only' ? text.noPermission.project : undefined,
                  items: compositionVersions.options.map(option => ({
                    label: option.label,
                    selected: option.value === version.name,
                  })),
                }
              : undefined
          }
        />
      </div>
    );
  },
});

const targetStates = [
  ...(Object.keys(compositionTargets) as (keyof typeof compositionTargets)[]),
  'errors open',
  'view only',
  'moving',
  'loading',
  'couldn’t load',
] as const;

type TargetState = (typeof targetStates)[number];

const quiet: readonly TargetState[] = ['up to date', 'incremental', 'no schema'];

function Targets({ state }: { state: TargetState }): ReactElement {
  const [openId, setOpenId] = useState(state === 'errors open' ? 'production' : undefined);
  const key =
    state === 'errors open' || state === 'view only'
      ? 'fails'
      : state === 'moving'
        ? 'ready'
        : state in compositionTargets
          ? (state as keyof typeof compositionTargets)
          : 'up to date';
  const many = key === 'many targets';
  const report = { href: '#report', kind: 'internal' as const };
  return (
    <CompositionTargets
      state={state === 'loading' ? 'loading' : state === 'couldn’t load' ? 'error' : 'populated'}
      targets={compositionTargets[key].slice(0, 8).map(seed => {
        const moving = state === 'moving' && seed.id === 'production';
        return {
          id: seed.id,
          name: seed.name,
          composesOn: seed.composesOn,
          status: seed.status,
          errors: seed.errors,
          reportLink: seed.errors ? { ...report, children: text.fullReport } : undefined,
          setting: {
            label: moving ? text.setting.moving : seed.setting,
            busy: moving,
            disabledReason: state === 'view only' ? text.noPermission.target : undefined,
            items: [
              text.setting.projectDefault,
              ...compositionVersions.options.map(option => option.label),
            ].map(label => ({ label, selected: label === seed.setting })),
          },
          tryAction: seed.untried ? { label: text.tryNext, onClick: noop } : undefined,
        };
      })}
      link={quiet.includes(state) ? undefined : { ...report, children: text.upgradeReport }}
      openId={openId}
      onOpenChange={setOpenId}
      search={many ? { value: '', onValueChange: noop } : undefined}
      count={many ? `Showing 8 of ${compositionTargets[key].length}` : undefined}
      onLoadMore={many ? noop : undefined}
      onRetry={noop}
      labels={compositionTargetsLabels[quiet.includes(state) ? 'quiet' : 'next']}
    />
  );
}

/**
 * Figma's CompositionTargets. A target that fails opens its errors under its row. The Filter
 * button of `many targets` is on the Composition screen, where it has a menu.
 */
export const TargetsTable = createPreview({
  controls: defineControls({
    state: { type: 'select', options: targetStates, default: 'up to date' },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <Targets key={values.state} state={values.state} />
    </div>
  ),
});

const localStates = [
  ...(Object.keys(localCompositionRows) as (keyof typeof localCompositionRows)[]),
  'other method',
  'loading',
] as const;

/** Figma's LocalComposition. */
export const Local = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: localStates, default: 'all targets' },
  }),
  render: ({ state }) => (
    <div className={blockPreviewStyles.page}>
      <LocalComposition
        state={state === 'loading' ? 'loading' : 'default'}
        labels={localCompositionText.labels}
        description={
          state === 'other method'
            ? localCompositionText.otherMethod
            : localCompositionText.description
        }
        rows={
          state === 'other method' || state === 'loading' ? undefined : localCompositionRows[state]
        }
      />
    </div>
  ),
});
