import { useState } from 'react';
import type { NewTicketFormProps } from '../components/forms/new-ticket-form/new-ticket-form';
import { support, type TicketPriority } from './support';

const text = support.form;
const order: readonly TicketPriority[] = ['normal', 'high', 'urgent'];

type Options = {
  /** Starts with a subject and a description typed in. */
  filled?: boolean;
  /** Starts as it looks after sending it empty. */
  checked?: boolean;
  /** Starts with the request's error shown, and sending fails. */
  fails?: boolean;
  /** Starts on its way. */
  busy?: boolean;
  /** Opened from an error page: the place and error ID come along. */
  fromError?: boolean;
  onCancel: () => void;
  /** Given the ticket as written. Answers with why it wasn't sent, if it wasn't. */
  onSent: (ticket: { subject: string; body: string; priority: TicketPriority }) => string | void;
};

/** Holds a ticket being written, checks it and sends it after a moment, as the app would. */
export function useNewTicketForm(options: Options): NewTicketFormProps {
  const [priority, setPriority] = useState<TicketPriority>('normal');
  const [subject, setSubject] = useState(options.filled ? text.filled.subject : '');
  const [body, setBody] = useState(options.filled ? text.filled.body : '');
  const [where, setWhere] = useState<string>(text.whereValue);
  const [checked, setChecked] = useState(options.checked ?? false);
  const [busy, setBusy] = useState(options.busy ?? false);
  const [failed, setFailed] = useState<string | boolean>(options.fails ?? false);

  const subjectShort = subject.trim().length < 2;
  const bodyShort = body.trim().length < 5;

  return {
    priority: {
      label: text.priority,
      value: priority,
      onValueChange: value => setPriority(value as TicketPriority),
      options: order.map(value => ({ value, label: support.priorities[value] })),
      help: text.priorityHelp[priority],
    },
    subject: {
      label: text.subject,
      value: subject,
      onValueChange: setSubject,
      placeholder: text.subjectPlaceholder,
      error: checked && subjectShort ? text.subjectError : undefined,
    },
    description: {
      label: text.body,
      value: body,
      onValueChange: setBody,
      placeholder: text.bodyPlaceholder,
      error: checked && bodyShort ? text.bodyError : undefined,
    },
    where: options.fromError
      ? { label: text.where, value: where, onValueChange: setWhere, help: text.whereHelp }
      : undefined,
    error: typeof failed === 'string' ? failed : failed ? text.failed : undefined,
    busy,
    labels: text.labels,
    onCancel: options.onCancel,
    onSubmit: () => {
      setChecked(true);
      if (subjectShort || bodyShort) {
        return;
      }
      setBusy(true);
      setFailed(false);
      window.setTimeout(() => {
        setBusy(false);
        if (options.fails) {
          setFailed(true);
        } else {
          const refused = options.onSent({ subject: subject.trim(), body: body.trim(), priority });
          if (refused) {
            setFailed(refused);
          }
        }
      }, 900);
    },
  };
}
