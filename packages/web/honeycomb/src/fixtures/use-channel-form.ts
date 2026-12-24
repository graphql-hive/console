import { useState } from 'react';
import type { ChannelFormProps } from '../components/forms/channel-form/channel-form';
import { channelProjects, channelsText, type ChannelType } from './notifications';

const text = channelsText.form;
const types: readonly ChannelType[] = ['webhook', 'slack', 'discord', 'teams'];

export const channelFormPresets = [
  'empty',
  'webhook',
  'testing',
  'tested',
  'test failed',
  'endpoint error',
  'slack',
  'slack error',
  'slack not connected',
  'discord',
  'teams',
  'saving',
  'save failed',
  'edit',
] as const;

export type ChannelFormPreset = (typeof channelFormPresets)[number];

export type ChannelFormStart = {
  type?: ChannelType;
  name?: string;
  destination?: string;
  projects?: readonly string[];
};

const starts: Record<ChannelFormPreset, ChannelFormStart> = {
  empty: {},
  webhook: { type: 'webhook', name: 'On-call', destination: 'https://hooks.acme.dev/hive' },
  testing: { type: 'webhook', name: 'On-call', destination: 'https://hooks.acme.dev/hive' },
  tested: { type: 'webhook', name: 'On-call', destination: 'https://hooks.acme.dev/hive' },
  'test failed': { type: 'webhook', name: 'On-call', destination: 'https://hooks.acme.dev/hive' },
  'endpoint error': { type: 'webhook', name: 'On-call', destination: 'hooks.acme.dev/hive' },
  slack: { type: 'slack', name: '#prod-alerts', destination: '#prod-alerts' },
  'slack error': { type: 'slack', name: '#prod-alerts', destination: 'prod-alerts' },
  'slack not connected': { type: 'slack', name: '#prod-alerts' },
  discord: { type: 'discord', name: 'Mobile team' },
  teams: { type: 'teams', name: 'Platform' },
  saving: { type: 'webhook', name: 'On-call', destination: 'https://hooks.acme.dev/hive' },
  'save failed': { type: 'webhook', name: 'On-call', destination: 'https://hooks.acme.dev/hive' },
  edit: {
    type: 'webhook',
    name: 'On-call',
    destination: 'https://hooks.acme.dev/hive',
    projects: ['storefront-api'],
  },
};

type Options = {
  preset?: ChannelFormPreset;
  /** The organization is connected to Slack. */
  slackConnected?: boolean;
  /** What the form opens with, in place of the preset's, for a channel a screen asked for. */
  start?: ChannelFormStart;
  /** The projects to offer, when a screen has its organization's. */
  projectOptions?: readonly { value: string; label: string }[];
  onCancel: () => void;
  /** Given the channel as filled in. Answers with why it wasn't saved, if it wasn't. */
  onSaved: (
    name: string,
    channel: { type: ChannelType; destination: string; projects: readonly string[] },
  ) => string | void;
};

type TestState = NonNullable<NonNullable<ChannelFormProps['test']>['state']>;

/** Holds a channel being made or edited, checks it and saves it after a moment, as the app would. */
export function useChannelForm(options: Options): ChannelFormProps {
  const preset = options.preset ?? 'empty';
  const start = options.start ?? starts[preset];
  const offered = options.projectOptions ?? channelProjects;
  const edit = preset === 'edit';
  const connected = (options.slackConnected ?? true) && preset !== 'slack not connected';

  const [name, setName] = useState(start.name ?? '');
  const [type, setType] = useState<ChannelType | undefined>(start.type);
  const [destination, setDestination] = useState(start.destination ?? '');
  const [left, setLeft] = useState(preset === 'endpoint error' || preset === 'slack error');
  const [projects, setProjects] = useState<readonly string[]>(start.projects ?? []);
  const [test, setTest] = useState<TestState>(
    preset === 'testing'
      ? 'sending'
      : preset === 'tested'
        ? 'delivered'
        : preset === 'test failed'
          ? 'failed'
          : 'idle',
  );
  const [busy, setBusy] = useState(preset === 'saving');
  const [failed, setFailed] = useState<string | boolean>(preset === 'save failed');

  const slack = type === 'slack';
  const valid = slack ? /^[#@]./.test(destination) : /^https?:\/\/./.test(destination);
  const usable = type !== undefined && (!slack || connected);
  const wrong = left && destination !== '' && !valid;
  const labels = projects.map(
    value => offered.find(project => project.value === value)?.label ?? value,
  );
  const wording = edit ? text.save : text.create;

  return {
    name: {
      label: text.name,
      value: name,
      onValueChange: setName,
      placeholder: text.namePlaceholder,
      help: text.nameHelp,
    },
    type: {
      label: text.type,
      value: type,
      onValueChange: value => {
        setType(value as ChannelType);
        setDestination('');
        setLeft(false);
        setTest('idle');
      },
      options: types.map(value => ({ value, label: text.types[value] })),
      placeholder: text.typePlaceholder,
      readOnly: edit,
      help: slack && !connected ? text.slackNotConnected : undefined,
      link: slack && !connected ? text.connectSlack : undefined,
    },
    destination: usable
      ? {
          label: slack ? text.slackChannel : text.endpoint,
          value: destination,
          onValueChange: value => {
            setDestination(value);
            setTest('idle');
          },
          onBlur: () => setLeft(true),
          placeholder: slack ? undefined : text.endpointPlaceholder[type],
          help: slack ? text.slackHelp : type === 'webhook' ? text.endpointHelp : undefined,
          error: wrong ? (slack ? text.slackError : text.endpointError) : undefined,
          link: type === 'discord' || type === 'teams' ? text.setUp[type] : undefined,
        }
      : undefined,
    test: usable
      ? {
          state: test,
          result:
            test === 'delivered'
              ? text.tested.delivered
              : test === 'failed'
                ? text.tested.failed
                : undefined,
          disabled: !valid,
          onTest: () => {
            setTest('sending');
            window.setTimeout(
              () => setTest(preset === 'test failed' ? 'failed' : 'delivered'),
              900,
            );
          },
          labels: text.test,
        }
      : undefined,
    projects: usable
      ? {
          label: text.projects,
          help: text.projectsHelp,
          value: projects,
          onValueChange: setProjects,
          options: offered,
          allLabel: text.allProjects,
          display:
            labels.length === 0
              ? text.allProjects
              : labels.length > 2
                ? text.more(labels[0]!, labels.length - 1)
                : labels.join(', '),
        }
      : undefined,
    error:
      typeof failed === 'string'
        ? failed
        : failed
          ? edit
            ? text.saveFailed
            : text.failed
          : undefined,
    busy,
    submitDisabled: !usable || name.trim() === '' || !valid,
    labels: { cancel: text.cancel, submit: wording.submit, saving: wording.saving },
    onCancel: options.onCancel,
    onSubmit: () => {
      setBusy(true);
      setFailed(false);
      window.setTimeout(() => {
        setBusy(false);
        if (preset === 'save failed') {
          setFailed(true);
        } else if (type) {
          const refused = options.onSaved(name.trim(), { type, destination, projects });
          if (refused) {
            setFailed(refused);
          }
        }
      }, 900);
    },
  };
}
