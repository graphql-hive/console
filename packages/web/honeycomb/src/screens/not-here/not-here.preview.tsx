import { useEffect, useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { NotHere } from '../../components/layouts/not-here/not-here';
import { PageWide } from '../../components/layouts/page/page';
import { notHereErrorId, notHereText } from '../../fixtures/labels';
import type { Scope } from '../../fixtures/navigation';
import { FixtureShell } from '../fixture-shell';

export const nav: NavPath = 'Screens/NotHere';

type Kind = keyof typeof notHereText;

const kinds = Object.keys(notHereText) as Kind[];

// The Header and Sidebar step up to the nearest thing that exists.
const shell: Record<Kind, Scope> = {
  page: 'target',
  organization: 'organization',
  project: 'organization',
  target: 'project',
  error: 'target',
  'request failed': 'target',
};

function Body({ kind }: { kind: Kind }): ReactElement {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);
  const text = notHereText[kind];
  return (
    <NotHere
      title={text.title}
      lede={text.lede}
      errorId={
        kind === 'request failed'
          ? {
              label: notHereErrorId.label,
              value: notHereErrorId.value,
              copyLabel: copied ? notHereErrorId.copied : notHereErrorId.copy,
              onCopy: () => setCopied(true),
            }
          : undefined
      }
      actions={text.actions.map(label => ({ label, onClick: () => {} }))}
    />
  );
}

/**
 * Figma's Screen / Not here, on Page / Wide. A missing organization has a Header that reads Choose
 * organization, with no Sidebar, pins, bell or page toolbar.
 */
export const NotHereScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({ kind: { type: 'radio', options: kinds, default: 'page' } }),
  render: values => (
    <FixtureShell scope={shell[values.kind]} noOrganization={values.kind === 'organization'}>
      {({ toolbar }) => (
        <PageWide toolbar={toolbar}>
          <Body kind={values.kind} />
        </PageWide>
      )}
    </FixtureShell>
  ),
});
