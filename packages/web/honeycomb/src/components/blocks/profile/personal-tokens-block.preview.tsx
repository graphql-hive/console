import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  personalTokenOrganizations,
  personalTokensBlockLabels,
  profileSettings,
  type PersonalTokenOrganizationFixture,
} from '../../../fixtures/profile-settings';
import { PersonalTokensBlock, type PersonalTokenOrganization } from './personal-tokens-block';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/PersonalTokensBlock';

const text = profileSettings.tokens;

const withActions = (
  organizations: readonly PersonalTokenOrganizationFixture[],
): PersonalTokenOrganization[] =>
  organizations.map(organization => ({
    ...organization,
    summary: organization.stopped
      ? text.stopped(organization.name)
      : organization.canCreate
        ? text.count(
            organization.tokens.length,
            organization.tokens.filter(token => token.expired).length,
          )
        : text.cannotCreate(organization.name),
    action: organization.canCreate ? { label: text.create, onClick: () => {} } : undefined,
    tokens: organization.tokens.map(token => ({
      ...token,
      menu: {
        label: text.menu(token.title),
        items: [
          { label: text.details },
          { type: 'divider' },
          { label: token.expired ? text.remove : text.revoke, tone: 'danger' },
        ],
      },
    })),
  }));

const data = Object.keys(personalTokenOrganizations) as (keyof typeof personalTokenOrganizations)[];

export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: ['list', 'loading', 'error'], default: 'list' },
    tokens: { type: 'radio', options: data, default: 'list' },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.width.full}>
        <PersonalTokensBlock
          state={values.state}
          organizations={withActions(personalTokenOrganizations[values.tokens])}
          onRetry={() => {}}
          labels={personalTokensBlockLabels}
        />
      </div>
    </div>
  ),
});
