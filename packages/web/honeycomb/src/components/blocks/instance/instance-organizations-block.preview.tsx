import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { showMore } from '../../../fixtures/labels';
import {
  formatCount,
  instanceOrganizations,
  instanceOrganizationsLabels,
} from '../../../fixtures/manage-instance';
import type { TableSort } from '../../data/table/table';
import {
  InstanceOrganizationsBlock,
  type InstanceOrganization,
  type InstanceOrganizationsBlockProps,
} from './instance-organizations-block';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/InstanceOrganizationsBlock';

const organizations: InstanceOrganization[] = instanceOrganizations.slice(0, 5).map(row => ({
  id: row.id,
  name: row.name,
  owner: row.owner,
  users: formatCount(row.users),
  projects: formatCount(row.projects),
  targets: formatCount(row.targets),
  schemaPushes: formatCount(row.schemaPushes),
  persistedOperations: formatCount(row.persistedOperations),
  collectedOperations: formatCount(row.collectedOperations),
}));

const long: InstanceOrganization = {
  ...organizations[0]!,
  id: 'long',
  name: 'the-graphql-platform-team-of-a-company-with-a-very-long-organization-slug',
  owner: 'a-very-long-mailbox-name-for-the-platform-team@a-long-company-domain.example.com',
};

type State = NonNullable<InstanceOrganizationsBlockProps['state']> | 'none' | 'long names';

function Organizations({ state }: { state: State }): ReactElement {
  const [sort, setSort] = useState<TableSort>({ key: 'collectedOperations', direction: 'desc' });
  const rows =
    state === 'none' ? [] : state === 'long names' ? [long, ...organizations] : organizations;
  return (
    <InstanceOrganizationsBlock
      state={state === 'none' || state === 'long names' ? 'populated' : state}
      total={state === 'none' ? '0' : formatCount(instanceOrganizations.length)}
      organizations={rows}
      sort={sort}
      onSortChange={setSort}
      onCopyId={() => {}}
      tableFooter={
        rows.length > 0
          ? {
              text: showMore.showing(rows.length, instanceOrganizations.length),
              action: { label: showMore.more(20), onClick: () => {} },
            }
          : undefined
      }
      labels={instanceOrganizationsLabels}
      onRetry={() => {}}
    />
  );
}

export const Playground = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: {
      type: 'radio',
      options: ['populated', 'none', 'long names', 'loading', 'error'],
      default: 'populated',
    },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <Organizations state={values.state} />
    </div>
  ),
});
