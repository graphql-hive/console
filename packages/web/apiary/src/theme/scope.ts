import './scope.css';
import { SCOPE_ATTR } from './scope-attr';

/** Spread onto a component's root, and onto anything it portals out of that root. */
export const scope = { [SCOPE_ATTR]: '' } as const;
