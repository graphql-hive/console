import type { HTMLAttributes } from 'react';
import { scope } from '../../../theme/scope';

/**
 * Wraps what a popover or a dialog holds. They are drawn outside the brick that opens them, so
 * what they hold needs Apiary's scope again.
 */
export const Scoped = (props: HTMLAttributes<HTMLDivElement>) => <div {...scope} {...props} />;
