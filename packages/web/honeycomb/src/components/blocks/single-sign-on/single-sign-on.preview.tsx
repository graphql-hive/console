import { useState, type ReactElement } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { roleOptions } from '../../../fixtures/membership';
import {
  defaultRoleField,
  joiningLabels,
  joiningRules,
  scimBlock,
  scimDecisions,
  scimLabels,
  verifiedDomains,
  verifiedDomainsLabels,
} from '../../../fixtures/organization-settings';
import { JoiningBlock } from './joining-block';
import { ScimBlock } from './scim-block';
import { VerifiedDomainsBlock } from './verified-domains-block';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/SingleSignOn';

function HeldDomains(): ReactElement {
  const [required, setRequired] = useState(true);
  return (
    <VerifiedDomainsBlock
      domains={verifiedDomains}
      onAdd={() => {}}
      required={required}
      onRequiredChange={setRequired}
      labels={verifiedDomainsLabels}
    />
  );
}

/** Manage, Verify and Add domain lead nowhere yet. */
export const VerifiedDomains = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.width.full}>
      <HeldDomains />
    </div>
  </div>
));

function HeldJoining(): ReactElement {
  const [rules, setRules] = useState(joiningRules);
  const [role, setRole] = useState<string | undefined>('viewer');
  return (
    <JoiningBlock
      rules={rules}
      onRuleChange={(id, on) =>
        setRules(now => now.map(rule => (rule.id === id ? { ...rule, on } : rule)))
      }
      defaultRole={{
        ...defaultRoleField,
        value: role,
        onValueChange: setRole,
        options: roleOptions,
      }}
      labels={joiningLabels}
    />
  );
}

/** Each switch takes effect at once. */
export const Joining = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.width.full}>
      <HeldJoining />
    </div>
  </div>
));

function HeldScim(): ReactElement {
  const [required, setRequired] = useState(true);
  return (
    <ScimBlock
      status={scimBlock.status}
      baseUrl={scimBlock.baseUrl}
      required={required}
      onRequiredChange={setRequired}
      decisions={scimDecisions}
      link={{ label: scimBlock.link, href: '#' }}
      labels={scimLabels}
    />
  );
}

/** Takes Joining's place once SCIM is on. */
export const Scim = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.width.full}>
      <HeldScim />
    </div>
  </div>
));
