import type { ReactNode } from 'react';
import { scope } from '../../../theme/scope';

/**
 * Wraps what a popover or a dialog holds. They are drawn outside the brick that opens them, so
 * what they hold needs Apiary's scope again.
 */
export const Scoped = ({ children }: { children: ReactNode }) => <div {...scope}>{children}</div>;
