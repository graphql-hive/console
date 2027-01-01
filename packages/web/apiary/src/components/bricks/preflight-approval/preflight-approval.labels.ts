export type PreflightApprovalLabels = {
  title: string;
  /** Starts the description for a script the person has not approved before. */
  shared: string;
  /** Starts the description for a script that changed since the person approved it. */
  changed: string;
  /** The rest of the description: what the script can do. */
  body: string;
  /** Names the script's text for assistive technology. */
  source: string;
  /** Leaves the script off. */
  keepOff: string;
  approve: string;
};

export const defaultPreflightApprovalLabels: PreflightApprovalLabels = {
  title: 'Review preflight script',
  shared: 'This script is shared and may have been written by someone else.',
  changed: 'This script has changed since you approved it.',
  body: 'It runs in your browser before requests. It can read your environment variables, ask you for input, change request headers and send data to any server. Approve it only if you trust what it does.',
  source: 'Preflight script source',
  keepOff: 'Keep off',
  approve: 'Approve script',
};
