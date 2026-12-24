import type { ActionEntry } from '../components/blocks/action-list/action-list';

const nothing = () => undefined;

const auditLog: ActionEntry = {
  icon: 'clock-counter-clockwise',
  title: 'Audit log',
  subtitle: 'CSV · link also emailed',
  type: 'Export',
  onClick: nothing,
};

const invoice: ActionEntry = {
  icon: 'upload-simple',
  title: 'Invoice · October',
  subtitle: '€84 · Paid',
  type: 'Download',
  href: '#/acme/subscription/invoices/october.pdf',
};

/** Figma's Content / Exports, by state: the audit log export and the latest invoice of `acme`. */
export const exportRows: Record<string, ActionEntry[]> = {
  populated: [auditLog, invoice],
  'choosing-range': [{ ...auditLog, selected: true }, invoice],
  preparing: [
    { ...auditLog, icon: 'circle-notch', subtitle: 'Preparing 1–19 Nov…', onClick: undefined },
    invoice,
  ],
  ready: [
    {
      ...auditLog,
      subtitle: '1–19 Nov · ready, also emailed',
      type: 'Download',
      onClick: undefined,
      href: '#/acme/audit-log/export.csv',
    },
    invoice,
  ],
  'export-failed': [
    {
      ...auditLog,
      tone: 'danger',
      titleTone: 'danger',
      subtitle: 'Couldn’t create the export.',
      type: 'Try again',
    },
    invoice,
  ],
  'invoice-due': [
    auditLog,
    { ...invoice, subtitle: '€84 · due 30 Nov', status: { tone: 'warning', label: 'Due' } },
  ],
  'invoice-no-pdf': [
    auditLog,
    { ...invoice, subtitle: '€84 · PDF not ready yet', type: undefined, href: undefined },
  ],
  'no-audit-permission': [invoice],
  'no-invoices': [auditLog],
  'self-hosted': [auditLog],
};

const settings = '#/acme/settings';

const sso: ActionEntry = {
  icon: 'shield-check',
  title: 'Single sign-on',
  subtitle: 'OIDC · 2 domains · invite required',
  caret: true,
  href: `${settings}/sso`,
};

const policy: ActionEntry = {
  icon: 'check-circle',
  title: 'Schema policy',
  subtitle: '4 rules · 3 errors, 1 warning',
  caret: true,
  href: `${settings}/policy`,
};

const tokens: ActionEntry = {
  icon: 'key',
  title: 'Access tokens',
  subtitle: '3 active · 1 expires 23 Nov',
  status: { tone: 'warning', label: 'Expires soon' },
  caret: true,
  href: `${settings}/access-tokens`,
};

const audit: ActionEntry = {
  icon: 'clock-counter-clockwise',
  title: 'Audit log',
  subtitle: 'Enabled',
  caret: true,
  href: `${settings}/audit-log`,
};

/** Figma's Content / Organization settings, by state. */
export const settingRows: Record<string, ActionEntry[]> = {
  populated: [sso, policy, tokens, audit],
  'overrides-allowed': [
    sso,
    { ...policy, subtitle: '3 errors, 1 warning · overridable' },
    tokens,
    audit,
  ],
  'not-set-up': [
    { ...sso, subtitle: 'Not set up', caret: false, type: 'Set up' },
    { ...policy, subtitle: 'No rules' },
    { ...tokens, subtitle: 'None yet', status: undefined },
    audit,
  ],
  'email-failed': [
    sso,
    policy,
    tokens,
    audit,
    {
      icon: 'envelope-simple',
      title: 'Emails',
      subtitle: '1 failed delivery',
      tone: 'danger',
      titleTone: 'danger',
      caret: true,
      href: `${settings}/emails`,
    },
  ],
};

/** Rows that stretch: long text, a row that is neither a link nor a button, every end piece at once. */
export const actionRowsEdge: ActionEntry[] = [
  {
    icon: 'shield-check',
    title: 'Single sign-on with a very long provider name that will not fit',
    subtitle: 'OIDC · 14 verified domains · invite required for every new member',
    status: { tone: 'warning', label: 'Needs attention' },
    type: 'Set up',
    caret: true,
    href: `${settings}/sso`,
  },
  { icon: 'key', title: 'Access tokens' },
  { icon: 'upload-simple', title: 'Invoice · October', subtitle: '€84 · PDF not ready yet' },
];
