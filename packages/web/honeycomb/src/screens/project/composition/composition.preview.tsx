import { useEffect, useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  Banner,
  Dialog,
  ToastProvider,
  useToast,
  type MenuItems,
} from '@graphql-hive/honeycomb-primitives';
import { CompositionMethod } from '../../../components/blocks/composition/composition-method';
import {
  CompositionTargets,
  type CompositionTarget,
} from '../../../components/blocks/composition/composition-targets';
import { CompositionVersion } from '../../../components/blocks/composition/composition-version';
import { LocalComposition } from '../../../components/blocks/composition/local-composition';
import { NoAccessBlock } from '../../../components/blocks/no-access-block/no-access-block';
import { FilterMenu } from '../../../components/filters/filter-menu/filter-menu';
import { MarginNote } from '../../../components/layouts/margin-note/margin-note';
import { NotHere } from '../../../components/layouts/not-here/not-here';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageArticle, PageWide } from '../../../components/layouts/page/page';
import { Stack } from '../../../components/layouts/stack/stack';
import {
  compositionBanners,
  compositionMethod,
  compositionNotes,
  compositionPage,
  compositionTargets,
  compositionTargetsLabels,
  compositionVersions,
  localCompositionRows,
  localCompositionText,
  type CompositionMethodName,
  type CompositionTargetSeed,
} from '../../../fixtures/composition';
import { filterRowLabels, toastLabels } from '../../../fixtures/labels';
import { nectar, send, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import {
  ProjectCompositionDocument,
  RunUpgradeReportDocument,
  SetProjectCompositionVersionDocument,
  SetTargetCompositionVersionDocument,
  toCompositionTargets,
} from '../../../fixtures/queries/composition';
import { FixtureShell, useScreenPlace, type FixtureLink } from '../../fixture-shell';

export const nav: NavPath = 'Screens/Project/Composition';

type BannerName = keyof typeof compositionBanners;

type Scene = {
  method?: CompositionMethodName;
  version?: 'current' | 'next';
  targets?: keyof typeof compositionTargets;
  local?: keyof typeof localCompositionRows;
  notes?: keyof typeof compositionNotes;
  banner?: BannerName;
  /** The target whose errors start open, or that is on its way to the next version. */
  open?: string;
  moving?: string;
  viewOnly?: boolean;
};

const next = { version: 'next', local: 'split', notes: 'next version' } as const;

const scenes = {
  // What nectar answers for the project the shell is in. Every other state is one of Figma's frames.
  'from nectar': {},
  'up to date': { targets: 'up to date' },
  'production fails': { ...next, targets: 'fails', banner: 'fails' },
  'errors open': { ...next, targets: 'fails', banner: 'fails', open: 'production' },
  'every target ready': { ...next, targets: 'ready', banner: 'ready' },
  'view only': { ...next, targets: 'fails', banner: 'fails', viewOnly: true },
  moving: { ...next, targets: 'ready', banner: 'moving', moving: 'production' },
  moved: { ...next, targets: 'moved', local: 'all targets' },
  'couldn’t move': { ...next, targets: 'ready', banner: 'couldn’t move' },
  'moved and failing': {
    targets: 'moved and failing',
    banner: 'moved and failing',
    notes: 'moved',
  },
  'a contract fails': { ...next, targets: 'contract fails', banner: 'contract fails' },
  'many targets': {
    ...next,
    targets: 'many targets',
    banner: 'many targets',
    local: 'many targets',
  },
  'not tried': { ...next, targets: 'not tried' },
  'no schema': { targets: 'no schema' },
  'self-hosted': { ...next, targets: 'fails', banner: 'self-hosted', notes: 'self-hosted' },
  'self-hosted moved': {
    targets: 'moved and failing',
    banner: 'self-hosted moved',
    notes: 'self-hosted moved',
  },
  external: { method: 'external', notes: 'external' },
  'external, view only': { method: 'external', notes: 'external', viewOnly: true },
  'legacy v1': { method: 'legacy', banner: 'legacy ready', notes: 'method only' },
  incremental: { targets: 'incremental', local: 'incremental', banner: 'incremental' },
  loading: {},
  'couldn’t load': { banner: 'couldn’t load' },
  'no access': {},
  'not federation': {},
} satisfies Record<string, Scene>;

type State = keyof typeof scenes;
const states = Object.keys(scenes) as State[];
const checks = Object.keys(compositionMethod.check) as (keyof typeof compositionMethod.check)[];
const tests = ['available', 'failed'] as const;

type Values = { state: State; check: (typeof checks)[number]; test: (typeof tests)[number] };

type Asking =
  | { kind: 'move'; id: string }
  | { kind: 'use'; method: CompositionMethodName }
  | undefined;

const text = compositionPage;
const method = compositionMethod;
const page = 8;
const wait = 900;

export function Composition({
  state,
  check,
  test,
  reportLink,
  onOpenReport,
  onOpenHistory,
  onOpenOverview,
}: Values & {
  reportLink?: FixtureLink;
  onOpenReport?: () => void;
  onOpenHistory?: () => void;
  onOpenOverview?: () => void;
}): ReactElement {
  const { organization, project: projectSlug, shell } = useScreenPlace('project');
  const asked = useAnswer(ProjectCompositionDocument, {
    organizationSlug: organization,
    projectSlug,
  });
  const live = state === 'from nectar';
  const project = live ? asked?.organizationBySlug?.projectBySlug : undefined;
  const offered = asked?.compositionVersions ?? [];
  const next = project?.nextCompositionVersion ?? undefined;
  const liveTargets = toCompositionTargets(
    project,
    compositionPage.setting.projectDefault,
    nectar.now,
  );
  const waiting = liveTargets.filter(target => next && target.composesOn !== next.name);
  const scene: Scene = live
    ? {
        method: project?.externalSchemaComposition
          ? 'external'
          : project?.isNativeFederationEnabled === false
            ? 'legacy'
            : 'native',
        version: next ? 'next' : 'current',
        notes: next ? 'next version' : 'quiet',
        viewOnly: project?.viewerCanModifySettings === false,
      }
    : scenes[state];
  // The drawn banners name production and Figma's dates, whichever target they are shown for.
  const liveBanner: BannerName | undefined = waiting.some(target => target.errors)
    ? 'fails'
    : waiting.some(target => target.status.tone === 'warning')
      ? 'contract fails'
      : waiting.length > 0 && waiting.every(target => target.status.label === 'Ready')
        ? 'ready'
        : undefined;
  const toasts = useToast();
  const reference = (targetSlug: string) => ({
    bySelector: { organizationSlug: organization, projectSlug, targetSlug },
  });
  // Says what happened: the toast when it went through, or why nectar refused it.
  const said = (refused: string | undefined, title: string) =>
    toasts.add(refused ? { tone: 'danger', title: refused } : { tone: 'success', title });
  const [retried, setRetried] = useState(false);
  const [inUse, setInUse] = useState<CompositionMethodName>(scene.method ?? 'native');
  const [viewing, setViewing] = useState(inUse);
  const [drawnSeeds, setDrawnSeeds] = useState<readonly CompositionTargetSeed[]>(
    scene.targets ? compositionTargets[scene.targets] : [],
  );
  const seeds: readonly CompositionTargetSeed[] = live ? liveTargets : drawnSeeds;
  const [drawnBanner, setDrawnBanner] = useState(scene.banner);
  const banner = live ? liveBanner : drawnBanner;
  const [openId, setOpenId] = useState(scene.open);
  const [movingId, setMovingId] = useState(scene.moving);
  const [asking, setAsking] = useState<Asking>();
  const [drawnDefault, setDrawnDefault] = useState<string>(
    compositionVersions[scene.version ?? 'current'].name,
  );
  const projectDefault = project?.compositionVersion?.name ?? drawnDefault;
  const versionOptions = live
    ? offered.map(version => ({ value: version.name, label: version.name, build: version.build }))
    : compositionVersions.options;
  const [endpoint, setEndpoint] = useState<string>(
    scene.method === 'external' ? method.endpoint.value : '',
  );
  const [secret, setSecret] = useState('');
  const [invalid, setInvalid] = useState(false);
  const [testing, setTesting] = useState(false);
  const [search, setSearch] = useState('');
  const [failing, setFailing] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [shown, setShown] = useState(page);

  useEffect(() => {
    if (!testing) {
      return;
    }
    const timer = setTimeout(() => setTesting(false), wait);
    return () => clearTimeout(timer);
  }, [testing]);

  // A project nectar doesn't have, as in another organization, is one that couldn't load.
  const failed = (state === 'couldn’t load' && !retried) || (live && !project);
  const loading = state === 'loading';
  const nextVersion = scene.version === 'next';
  const viewOnly = !!scene.viewOnly;
  const versionName = live
    ? (next?.name ?? offered.at(-1)?.name ?? '')
    : compositionVersions.options[1].value;
  const idOf = (name: string) => offered.find(version => version.name === name)?.id;
  const report = { ...reportLink, onClick: onOpenReport };

  const move = (id: string) => {
    setAsking(undefined);
    if (live) {
      const refused = send(SetTargetCompositionVersionDocument, {
        input: { target: reference(id), versionId: idOf(versionName) },
      });
      if (refused) {
        toasts.add({ tone: 'danger', title: refused });
      } else {
        toasts.add({
          tone: 'success',
          title: text.toasts.moved(id),
          description: text.toasts.movedDescription,
          action: { label: text.toasts.movedAction, onClick: () => onOpenHistory?.() },
        });
      }
      return;
    }
    setMovingId(id);
    setDrawnBanner(now => (now === 'ready' || now === 'couldn’t move' ? 'moving' : now));
    setTimeout(() => {
      setMovingId(undefined);
      setDrawnBanner(seeds.find(seed => seed.id === id)?.errors ? 'moved and failing' : undefined);
      setDrawnSeeds(now =>
        now.map(seed =>
          seed.id === id
            ? { ...seed, composesOn: versionName, setting: versionName, untried: false }
            : seed,
        ),
      );
      toasts.add({
        tone: 'success',
        title: text.toasts.moved(id),
        description: text.toasts.movedDescription,
        action: { label: text.toasts.movedAction, onClick: () => onOpenHistory?.() },
      });
    }, wait);
  };

  const set = (seed: CompositionTargetSeed, setting: string) => {
    if (setting === seed.setting) {
      return;
    }
    if (setting === versionName && seed.composesOn !== versionName) {
      setAsking({ kind: 'move', id: seed.id });
      return;
    }
    if (live) {
      said(
        send(SetTargetCompositionVersionDocument, {
          input: {
            target: reference(seed.id),
            versionId: setting === text.setting.projectDefault ? null : idOf(setting),
          },
        }),
        text.toasts.settingChanged(seed.name, setting),
      );
      return;
    }
    setDrawnSeeds(now => now.map(entry => (entry.id === seed.id ? { ...entry, setting } : entry)));
    toasts.add({ tone: 'success', title: text.toasts.settingChanged(seed.name, setting) });
  };

  const settingItems = (seed: CompositionTargetSeed): MenuItems => {
    const choices =
      scene.targets === 'incremental'
        ? [{ value: text.setting.projectDefault }, { value: 'Legacy v1' }]
        : [
            { value: text.setting.projectDefault },
            ...versionOptions.map(option => ({
              value: option.value,
              subtitle:
                nextVersion && option.value === versionName
                  ? text.setting.detail(option.build, seed.status.label)
                  : undefined,
            })),
          ];
    return choices.map(choice => ({
      label: choice.value,
      subtitle: 'subtitle' in choice ? choice.subtitle : undefined,
      selected: choice.value === seed.setting,
      onSelect: () => set(seed, choice.value),
    }));
  };

  const matches = seeds
    .filter(seed => seed.name.includes(search.trim().toLowerCase()))
    .filter(seed => !failing || seed.status.tone === 'danger');
  const many = seeds.length > 10;
  const visible = many ? matches.slice(0, shown) : matches;
  const targets: CompositionTarget[] = visible.map(seed => ({
    id: seed.id,
    name: seed.name,
    composesOn: seed.composesOn,
    status: seed.status,
    errors: seed.errors,
    reportLink: seed.errors
      ? { ...report, kind: 'internal', children: text.fullReport }
      : undefined,
    setting: {
      label: seed.id === movingId ? text.setting.moving : seed.setting,
      items: settingItems(seed),
      busy: seed.id === movingId,
      disabledReason: viewOnly ? text.noPermission.target : undefined,
    },
    tryAction:
      seed.untried && !viewOnly
        ? {
            label: text.tryNext,
            onClick: () => {
              if (live) {
                const refused = send(RunUpgradeReportDocument, {
                  input: { target: reference(seed.id) },
                });
                if (refused) {
                  toasts.add({ tone: 'danger', title: refused });
                }
                return;
              }
              setDrawnSeeds(now =>
                now.map(entry =>
                  entry.id === seed.id
                    ? { ...entry, untried: false, status: { tone: 'success', label: 'Ready' } }
                    : entry,
                ),
              );
            },
          }
        : undefined,
  }));

  const use = (name: CompositionMethodName) => {
    setAsking(undefined);
    setInUse(name);
    setDrawnBanner(undefined);
    toasts.add({ tone: 'success', title: text.toasts.methodChanged(method.names[name]) });
  };

  const valid = () => {
    const ok = /^https?:\/\/.+/.test(endpoint) && (inUse === 'external' || secret.length >= 8);
    setInvalid(!ok);
    return ok;
  };

  const looking = viewing !== inUse;
  const useAction = {
    label: method.use(method.names[viewing]),
    variant: viewing === 'legacy' ? ('danger' as const) : undefined,
    disabledReason: viewOnly ? text.noPermission.project : undefined,
    onClick: () => {
      if (viewing !== 'external' || valid()) {
        setAsking({ kind: 'use', method: viewing });
      }
    },
  };
  const compatibility = method.check[check];
  const testStatus = testing ? method.test.testing : method.test[test];
  const endpointError =
    invalid && !/^https?:\/\/.+/.test(endpoint) ? method.endpoint.invalid : undefined;
  const secretError = invalid && looking && secret.length < 8 ? method.secret.short : undefined;

  const methodBlock = (
    <CompositionMethod
      labels={method.labels}
      options={method.options}
      inUse={inUse}
      viewing={viewing}
      onViewingChange={value => {
        setViewing(value as CompositionMethodName);
        setInvalid(false);
      }}
      description={
        looking && viewing !== 'native'
          ? method.looking[viewing](method.names[inUse])
          : method.description[viewing]
      }
      endpoint={
        viewing === 'external'
          ? {
              label: method.endpoint.label,
              help: method.endpoint.help,
              placeholder: method.endpoint.placeholder,
              error: endpointError,
              value: endpoint,
              onValueChange: viewOnly ? undefined : setEndpoint,
            }
          : undefined
      }
      secret={
        viewing === 'external' && !viewOnly
          ? {
              label: method.secret.label,
              help: looking ? method.secret.newHelp : method.secret.help,
              placeholder: looking ? method.secret.placeholder : undefined,
              error: secretError,
              value: secret,
              onValueChange: setSecret,
            }
          : undefined
      }
      action={
        looking
          ? useAction
          : viewing === 'external' && !viewOnly
            ? {
                label: method.save,
                onClick: () => {
                  if (valid()) {
                    setSecret('');
                    toasts.add({ tone: 'success', title: text.toasts.endpointSaved });
                  }
                },
              }
            : undefined
      }
      status={
        viewing === 'native' && looking
          ? { tone: compatibility.tone, label: compatibility.label }
          : viewing === 'external' && !looking && !viewOnly
            ? testStatus
            : undefined
      }
      secondaryAction={
        viewing === 'native' && looking && compatibility.action
          ? { label: compatibility.action, onClick: () => onOpenReport?.() }
          : viewing === 'external' && !looking && !viewOnly
            ? { label: method.runTest, disabled: testing, onClick: () => setTesting(true) }
            : undefined
      }
      link={viewing === 'native' && looking ? { href: '#docs', children: method.link } : undefined}
      error={
        viewing === 'external' && !looking && !viewOnly && !testing && test === 'failed'
          ? method.testError
          : undefined
      }
    />
  );

  const shownBanner = failed
    ? compositionBanners['couldn’t load']
    : banner && compositionBanners[banner];
  const bannerAction = shownBanner?.action
    ? {
        label: shownBanner.label,
        disabled: banner === 'moving' || (shownBanner.action === 'move' && viewOnly),
        onClick: () => {
          if (failed) {
            setRetried(true);
          } else if (shownBanner.action === 'report') {
            onOpenReport?.();
          } else if (shownBanner.action === 'move') {
            setAsking({ kind: 'move', id: waiting[0]?.id ?? 'production' });
          } else {
            move('production');
          }
        },
      }
    : undefined;

  const moved = asking?.kind === 'move' ? seeds.find(seed => seed.id === asking.id) : undefined;
  // Which CLI composes like which targets: the newest version came with a CLI release.
  const liveLocalRows = offered
    .filter(version => version.name === versionName || version.name === projectDefault)
    .reverse()
    .map(version => {
      const cli = offered.find(one => one.cliVersion)?.cliVersion ?? '';
      const on = liveTargets.filter(target => target.composesOn === version.name);
      return {
        cli: version.cliVersion
          ? `${version.cliVersion} and later`
          : `${cli.replace(/\d+$/, patch => String(Number(patch) - 1))} and earlier`,
        composesOn: version.name,
        sameAs:
          on.length === 0
            ? 'none'
            : on.length === liveTargets.length
              ? 'all targets'
              : on.map(target => target.name).join(', '),
      };
    });
  const notes = compositionNotes[scene.notes ?? 'quiet'];

  // Hive's versions are for a Federation project it composes, so a Monolith such as inventory.
  if (state === 'not federation' || (live && project && !project.compositionVersion)) {
    return (
      <FixtureShell scope="project" {...shell}>
        {({ toolbar }) => (
          <PageWide toolbar={toolbar}>
            <NotHere
              title={text.notFederation.title}
              lede={text.notFederation.lede}
              actions={[{ label: text.notFederation.action, onClick: () => onOpenOverview?.() }]}
            />
          </PageWide>
        )}
      </FixtureShell>
    );
  }

  return (
    <FixtureShell scope="project" {...shell} startOn={{ section: 'Composition' }}>
      {({ toolbar }) => (
        <PageArticle
          toolbar={toolbar}
          head={<PageHead overline={text.overline} title={text.title} lede={text.lede} />}
          notes={
            loading || failed || state === 'no access'
              ? undefined
              : notes.map(note => (
                  <MarginNote
                    key={note.title}
                    tone="neutral"
                    title={note.title}
                    link={note.link ? { href: '#docs', children: note.link } : undefined}
                  >
                    {note.body}
                  </MarginNote>
                ))
          }
        >
          {state === 'no access' ? <NoAccessBlock labels={text.noAccess} /> : null}
          {shownBanner ? (
            <Banner tone={shownBanner.tone} action={bannerAction}>
              {shownBanner.text}
            </Banner>
          ) : null}
          {failed || state === 'no access' ? null : (
            <>
              <Stack gap={6}>
                {loading ? null : methodBlock}
                <CompositionVersion
                  state={loading ? 'loading' : 'default'}
                  label={text.version.title}
                  message={inUse === 'native' ? undefined : text.version[inUse]}
                  version={
                    inUse === 'native'
                      ? {
                          label: text.version.projectDefault,
                          name: projectDefault,
                          build: versionOptions.find(option => option.value === projectDefault)
                            ?.build,
                          disabledReason: viewOnly ? text.noPermission.project : undefined,
                          items: versionOptions.map(option => ({
                            label: option.label,
                            selected: option.value === projectDefault,
                            onSelect: () => {
                              if (option.value !== projectDefault && live) {
                                said(
                                  send(SetProjectCompositionVersionDocument, {
                                    input: {
                                      project: {
                                        bySelector: { organizationSlug: organization, projectSlug },
                                      },
                                      versionId: idOf(option.value) ?? '',
                                    },
                                  }),
                                  text.toasts.defaultChanged(option.label),
                                );
                              } else if (option.value !== projectDefault) {
                                setDrawnDefault(option.value);
                                toasts.add({
                                  tone: 'success',
                                  title: text.toasts.defaultChanged(option.label),
                                });
                              }
                            },
                          })),
                        }
                      : undefined
                  }
                />
              </Stack>
              {inUse === 'native' ? (
                <CompositionTargets
                  state={loading ? 'loading' : 'populated'}
                  targets={targets}
                  link={
                    nextVersion
                      ? { ...report, kind: 'internal', children: text.upgradeReport }
                      : undefined
                  }
                  openId={openId}
                  onOpenChange={setOpenId}
                  search={many ? { value: search, onValueChange: setSearch } : undefined}
                  filter={
                    many
                      ? {
                          labels: filterRowLabels,
                          filters: failing
                            ? [
                                {
                                  id: 'fails',
                                  name: 'Status',
                                  value: 'Fails',
                                  onRemove: () => setFailing(false),
                                },
                              ]
                            : [],
                          menu: {
                            kind: 'menu',
                            open: filterOpen,
                            onOpenChange: setFilterOpen,
                            content: (
                              <FilterMenu
                                label={filterRowLabels.row}
                                items={[
                                  {
                                    type: 'action',
                                    id: 'fails',
                                    label: 'Fails',
                                    current: failing,
                                    onSelect: () => {
                                      setFailing(!failing);
                                      setFilterOpen(false);
                                    },
                                  },
                                ]}
                              />
                            ),
                          },
                        }
                      : undefined
                  }
                  count={
                    many && matches.length > page
                      ? `Showing ${visible.length} of ${matches.length}`
                      : undefined
                  }
                  onLoadMore={
                    many && matches.length > visible.length
                      ? () => setShown(shown + page)
                      : undefined
                  }
                  onRetry={() => {}}
                  labels={compositionTargetsLabels[nextVersion ? 'next' : 'quiet']}
                />
              ) : null}
              <LocalComposition
                state={loading ? 'loading' : 'default'}
                labels={localCompositionText.labels}
                description={
                  inUse === 'native'
                    ? localCompositionText.description
                    : localCompositionText.otherMethod
                }
                rows={
                  inUse !== 'native'
                    ? undefined
                    : live
                      ? liveLocalRows
                      : localCompositionRows[scene.local ?? 'all targets']
                }
              />
            </>
          )}
          <Dialog
            open={asking?.kind === 'move'}
            onOpenChange={open => (open ? undefined : setAsking(undefined))}
            title={text.move.title(moved?.name ?? '')}
            alert
            actions={[
              { label: text.cancel, variant: 'secondary', onClick: () => setAsking(undefined) },
              moved?.errors
                ? { label: text.move.anyway, variant: 'danger', onClick: () => move(moved.id) }
                : {
                    label: text.move.submit(moved?.name ?? ''),
                    variant: 'primary',
                    onClick: () => move(moved?.id ?? ''),
                  },
            ]}
          >
            {moved?.errors
              ? text.move.failing(moved.name)
              : moved?.changes
                ? text.move.changes(moved.name)
                : text.move.plain(moved?.name ?? '')}
          </Dialog>
          <Dialog
            open={asking?.kind === 'use'}
            onOpenChange={open => (open ? undefined : setAsking(undefined))}
            title={text.use[asking?.kind === 'use' ? asking.method : 'external'].title}
            alert
            actions={[
              { label: text.cancel, variant: 'secondary', onClick: () => setAsking(undefined) },
              {
                label: method.use(method.names[viewing]),
                variant: viewing === 'legacy' ? 'danger' : 'primary',
                onClick: () => use(viewing),
              },
            ]}
          >
            {text.use[asking?.kind === 'use' ? asking.method : 'external'].body}
          </Dialog>
        </PageArticle>
      )}
    </FixtureShell>
  );
}

export function ProjectComposition(props: Parameters<typeof Composition>[0]): ReactElement {
  return (
    <ToastProvider labels={toastLabels}>
      <Composition {...props} />
    </ToastProvider>
  );
}

/**
 * Figma's Screen / Project composition, on Page / Article. `from nectar` is the project the shell
 * is in: its targets, versions and upgrade reports, where the project default, each target's
 * Setting, Try and the move are sent to nectar. Every other `state` is one of Figma's frames on
 * drawn data; from there the method, the project default, each target's Setting, the errors under
 * a failing target, the move and its confirmation all work. `check` is where the Native compatibility check stands when Native
 * isn't in use (start from `legacy v1` or `external` and pick Native), and `test` is how the
 * External endpoint's test ends.
 */
export const ProjectCompositionScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: states, default: 'from nectar' },
    check: { type: 'radio', options: checks, default: 'compatible' },
    test: { type: 'radio', options: tests, default: 'available' },
    ...sessionControls,
  }),
  render: ({ viewAs, reset, ...values }) => (
    <Session viewAs={viewAs} reset={reset}>
      <ProjectComposition key={values.state} {...values} />
    </Session>
  ),
});
