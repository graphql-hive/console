import type { ReactElement, ReactNode } from 'react';
import type { LinkAction } from '@graphql-hive/honeycomb-primitives';
import { EntryForm } from './entry-form';

export type SsoBlockProps = {
  /** The organization slug typed so far. */
  value: string;
  onValueChange: (value: string) => void;
  error?: ReactNode;
  /** The request is on its way: the button reads `labels.submitting` and nothing can be sent. */
  busy?: boolean;
  onSubmit: () => void;
  /** The link back: "Back to other sign-in options". */
  back: LinkAction;
  labels: {
    title: ReactNode;
    description: ReactNode;
    slug: string;
    slugPlaceholder: string;
    /** What a slug is, in the tip on the info icon beside the label. */
    slugHelp: ReactNode;
    /** Names the info icon for assistive technology: "What is an organization slug?". */
    slugHelpLabel: string;
    submit: ReactNode;
    submitting: ReactNode;
  };
};

/** Figma's SSO block: the organization slug that starts a single sign-on. */
export function SsoBlock({
  value,
  onValueChange,
  error,
  busy,
  onSubmit,
  back,
  labels,
}: SsoBlockProps): ReactElement {
  return (
    <EntryForm
      title={labels.title}
      description={labels.description}
      fields={[
        {
          name: 'slug',
          label: labels.slug,
          placeholder: labels.slugPlaceholder,
          autoComplete: 'organization',
          value,
          onValueChange,
          error,
          labelHelp: { label: labels.slugHelpLabel, text: labels.slugHelp },
        },
      ]}
      submit={{ label: labels.submit, busyLabel: labels.submitting }}
      busy={busy}
      onSubmit={onSubmit}
      link={back}
    />
  );
}
