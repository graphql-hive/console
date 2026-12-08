import { useEffect, useRef, useState, type ReactElement } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { Sheet } from '../components/floating/sheet/sheet';
import { ToastProvider, useToast } from '../components/floating/toast/toast';
import { Field } from '../components/forms/field/field';
import { Form, type FormAction } from '../components/forms/form/form';
import { ReviewRows } from '../components/forms/review-rows/review-rows';
import { Steps } from '../components/forms/steps/steps';
import { Button } from '../components/primitives/button/button';
import { Input } from '../components/primitives/input/input';
import { SettingRow } from '../components/primitives/setting-row/setting-row';
import { Textarea } from '../components/primitives/textarea/textarea';
import { sheetLabels, toastLabels } from '../fixtures/labels';
import { reservedRoleNames, rolePermissions } from '../fixtures/roles';
import { foundationsStyles } from '../foundations/foundations.css';
import { flowsPreviewStyles } from './flows.preview.css';

export const nav: NavPath = 'Flows/MultiStepForm';

const steps = [{ label: 'Details' }, { label: 'Permissions' }, { label: 'Review' }];

function NewRole(): ReactElement {
  const toasts = useToast();
  const [open, setOpen] = useState(false);
  const content = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [allowed, setAllowed] = useState<readonly string[]>(['schema-check']);
  const [checked, setChecked] = useState(false);
  const [sending, setSending] = useState(false);

  const trimmed = name.trim();
  const nameError = !checked
    ? undefined
    : !trimmed
      ? 'Give the role a name.'
      : reservedRoleNames.includes(trimmed)
        ? `${trimmed} is a built-in role. Pick another name.`
        : undefined;

  // Each step after the first starts at its first control, or on the answers when there is nothing
  // to fill in. The sheet puts the focus in the first step's Name field itself.
  useEffect(() => {
    if (step === 0) {
      return;
    }
    const first = content.current?.querySelector<HTMLElement>('input, textarea, [role="switch"]');
    (first ?? content.current)?.focus();
  }, [step]);

  // Each sheet starts empty. Clearing on open, not on close, keeps the closing sheet as it was.
  const start = () => {
    setOpen(true);
    setStep(0);
    setName('');
    setDescription('');
    setAllowed(['schema-check']);
    setChecked(false);
    setSending(false);
  };

  const submit = () => {
    if (step === 0) {
      setChecked(true);
      if (!trimmed || reservedRoleNames.includes(trimmed)) {
        return;
      }
    }
    if (step < 2) {
      setStep(step + 1);
      return;
    }
    setSending(true);
    setTimeout(() => {
      toasts.add({
        tone: 'success',
        title: 'Role created',
        description: `${trimmed} can now be given to members.`,
      });
      setOpen(false);
    }, 800);
  };

  const back: FormAction =
    step === 0
      ? { label: 'Cancel', variant: 'secondary', onClick: () => setOpen(false) }
      : { label: 'Back', variant: 'secondary', onClick: () => setStep(step - 1) };

  return (
    <div className={foundationsStyles.page}>
      <div>
        <Button onClick={start}>New role</Button>
      </div>
      <Sheet
        open={open}
        onOpenChange={setOpen}
        title="New role"
        description="A role is a set of permissions. Where they apply is chosen when you give the role to a member."
        labels={sheetLabels}
      >
        <Form
          onSubmit={submit}
          actions={[
            back,
            {
              label: step < 2 ? 'Next' : sending ? 'Creating…' : 'Create',
              submit: true,
              disabled: sending,
            },
          ]}
        >
          <Steps label="Progress" steps={steps} current={step} />
          <div ref={content} tabIndex={-1} className={flowsPreviewStyles.step}>
            {step === 0 ? (
              <>
                <Field label="Name" help="Capitalized. Not Admin or Viewer." error={nameError}>
                  <Input
                    value={name}
                    placeholder="Schema reviewer"
                    onChange={event => setName(event.target.value)}
                  />
                </Field>
                <Field label="Description">
                  <Textarea
                    value={description}
                    placeholder="What this role is for"
                    onChange={event => setDescription(event.target.value)}
                  />
                </Field>
              </>
            ) : step === 1 ? (
              <Field
                label="Permissions"
                help="Greyed-out permissions are ones your own role can’t give."
              >
                <div>
                  {rolePermissions.map(permission => (
                    <SettingRow
                      key={permission.id}
                      title={permission.title}
                      description={permission.description}
                      disabled={permission.locked}
                      checked={allowed.includes(permission.id)}
                      onCheckedChange={on =>
                        setAllowed(
                          on
                            ? [...allowed, permission.id]
                            : allowed.filter(id => id !== permission.id),
                        )
                      }
                    />
                  ))}
                </div>
              </Field>
            ) : (
              <ReviewRows
                items={[
                  { label: 'Name', value: trimmed },
                  { label: 'Description', value: description.trim() || 'None' },
                  {
                    label: 'Permissions',
                    value: `${allowed.length} of ${rolePermissions.length} allowed`,
                  },
                ]}
              />
            )}
          </div>
        </Form>
      </Sheet>
    </div>
  );
}

export const CreateARole = createPreview(() => (
  <ToastProvider labels={toastLabels}>
    <NewRole />
  </ToastProvider>
));
