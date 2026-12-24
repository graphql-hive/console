export type ToastsLabels = {
  /** Names the place toasts appear, for assistive technology. */
  region: string;
  /** Names a toast's close button. */
  dismiss: string;
};

export const defaultToastsLabels: ToastsLabels = {
  region: 'Notifications',
  dismiss: 'Dismiss',
};
