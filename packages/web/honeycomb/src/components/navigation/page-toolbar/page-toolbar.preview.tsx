import { useState } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Input, type MenuItems } from '@graphql-hive/honeycomb-primitives';
import { pageToolbarLabels, pinButtonLabels } from '../../../fixtures/labels';
import { usePins } from '../../../fixtures/pins';
import { Field } from '../../forms/field/field';
import { Form } from '../../forms/form/form';
import { PageToolbar, type PageToolbarProps } from './page-toolbar';
import { foundationsStyles } from '../../../foundations/foundations.css';
import { pageToolbarPreviewStyles } from './page-toolbar.preview.css';

export const nav: NavPath = 'Navigation/PageToolbar';

const page = 'page:insights';
const noop = () => {};

const steps: MenuItems = [
  { label: 'Request changes', onSelect: noop },
  { label: 'Back to draft', onSelect: noop },
  { label: 'Close proposal', tone: 'danger', onSelect: noop },
];

const actions: Record<
  string,
  Pick<PageToolbarProps, 'action' | 'secondaryAction' | 'menuAction'>
> = {
  none: {},
  action: { action: { label: 'New project', onClick: noop } },
  secondary: {
    action: { label: 'New project', onClick: noop },
    secondaryAction: { label: 'Edit layout', onClick: noop },
  },
  split: {
    action: {
      label: 'Approve',
      onClick: noop,
      split: { label: 'Other steps', items: steps },
    },
  },
  menu: { menuAction: { label: 'Change stage', items: steps } },
};

function Stage({ show, tools = true }: { show: keyof typeof actions; tools?: boolean }) {
  const pins = usePins('acme');
  return (
    <div className={`${foundationsStyles.page} ${pageToolbarPreviewStyles.stage}`}>
      <PageToolbar
        labels={pageToolbarLabels}
        pin={
          tools
            ? {
                labels: pinButtonLabels,
                pinned: pins.ids.includes(page),
                page: 'Insights',
                place: 'acme / production',
                groups: pins.groups,
                group: pins.groupOf(page),
                onPinnedChange: next => pins.setPinned(page, next),
                onGroupChange: group => pins.move(page, group),
                onCreateGroup: name => pins.createGroupWith(name, page),
              }
            : undefined
        }
        onCopyLink={tools ? noop : undefined}
        {...actions[show]}
      />
    </div>
  );
}

export const Playground = createPreview({
  controls: defineControls({
    action: {
      type: 'radio',
      options: ['none', 'action', 'secondary', 'split', 'menu'],
      default: 'none',
    },
    pinAndCopyLink: { type: 'boolean', default: true },
  }),
  render: values => <Stage show={values.action} tools={values.pinAndCopyLink} />,
});

export const WithActions = createPreview(() => <Stage show="secondary" />);

export const SplitAction = createPreview(() => <Stage show="split" />);

export const MenuAction = createPreview(() => <Stage show="menu" />);

function EditingStage() {
  const [editing, setEditing] = useState(false);
  return (
    <div className={`${foundationsStyles.page} ${pageToolbarPreviewStyles.stage}`}>
      <PageToolbar
        labels={pageToolbarLabels}
        onCopyLink={noop}
        action={{ label: 'New project', icon: 'plus', onClick: noop }}
        secondaryAction={{ label: 'Edit layout', onClick: () => setEditing(true) }}
        modeActions={
          editing
            ? [
                { label: 'Undo', disabled: true, onClick: noop },
                { label: 'Reset to default', onClick: noop },
                { label: 'Add block', variant: 'secondary', onClick: noop },
                { label: 'Done', variant: 'soft', onClick: () => setEditing(false) },
              ]
            : undefined
        }
      />
    </div>
  );
}

/** Edit layout swaps the page's actions for the mode's, and Done swaps them back. */
export const ModeActions = createPreview(() => <EditingStage />);

function FormStage({ requestFails = false }: { requestFails?: boolean }) {
  const [open, setOpen] = useState(false);
  const [slug, setSlug] = useState('');
  const [checked, setChecked] = useState(false);
  const [state, setState] = useState<'idle' | 'sending' | 'failed'>('idle');

  const valid = /^[a-z0-9-]+$/.test(slug);
  const close = () => {
    setOpen(false);
    setSlug('');
    setChecked(false);
    setState('idle');
  };
  const submit = () => {
    setChecked(true);
    if (!valid) {
      return;
    }
    setState('sending');
    setTimeout(() => (requestFails ? setState('failed') : close()), 800);
  };

  return (
    <div className={`${foundationsStyles.page} ${pageToolbarPreviewStyles.stage}`}>
      <PageToolbar
        labels={pageToolbarLabels}
        onCopyLink={noop}
        action={{
          label: 'Create target',
          form: {
            label: 'Create a target',
            open,
            onOpenChange: next => (next ? setOpen(true) : close()),
            content: (
              <Form
                title="Create a target"
                description="A target is a stage of this project, such as staging or development. Each target stands alone, with its own version of the schema, checks and usage."
                error={
                  state === 'failed' ? 'Failed to create target. Try again in a moment.' : undefined
                }
                onSubmit={submit}
                actions={[
                  { label: 'Cancel', variant: 'secondary', onClick: close },
                  {
                    label: 'Create target',
                    submit: true,
                    disabled: state === 'sending',
                  },
                ]}
              >
                <Field
                  label="Target slug"
                  help="Lowercase letters, numbers and dashes."
                  error={
                    checked && !valid ? 'Use lowercase letters, numbers and dashes.' : undefined
                  }
                >
                  <Input
                    placeholder="my-target"
                    value={slug}
                    onChange={event => setSlug(event.target.value)}
                  />
                </Field>
              </Form>
            ),
          },
        }}
      />
    </div>
  );
}

/**
 * Figma's Create target: a short form drops down under the toolbar, and the action stays pressed
 * while it shows. The slug's error wording is a stand-in; Figma doesn't draw it.
 */
export const WithForm = createPreview({
  controls: defineControls({ requestFails: { type: 'boolean', default: false } }),
  render: values => <FormStage requestFails={values.requestFails} />,
});
