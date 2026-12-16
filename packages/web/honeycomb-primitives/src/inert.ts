import { version } from 'react';

// React 19 made `inert` a boolean prop and reads '' as false. React 18 does not know the
// attribute and only lets a string through.
const asBoolean = Number.parseInt(version, 10) >= 19;

/** Spread on an element to take it, and what is inside it, out of the tab order and away from assistive technology. */
export const inert = (on: boolean): object => (on ? { inert: asBoolean ? true : '' } : {});
