import type { ReactElement } from 'react';
import { Banner } from '@graphql-hive/honeycomb-primitives';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { organizationSettings } from '../../../fixtures/organization-settings';

// Pieces the three organization Settings screens share, on fixture data. Not components to ship.

const text = organizationSettings;

export function SettingsHead({
  page,
}: {
  page: 'general' | 'integrations' | 'singleSignOn';
}): ReactElement {
  return (
    <PageHead
      titleKind="name"
      overline={text.overline}
      title={text[page].title}
      lede={text[page].lede}
    />
  );
}

/** Figma's Couldn't load on all three pages: one banner in place of the blocks. */
export function SettingsFailed({ onRetry }: { onRetry: () => void }): ReactElement {
  return (
    <Banner tone="danger" action={{ label: text.retry, onClick: onRetry }}>
      {text.failed}
    </Banner>
  );
}
