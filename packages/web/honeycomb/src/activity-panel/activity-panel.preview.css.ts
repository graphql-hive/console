import { style } from '@vanilla-extract/css';

export const stage = style({ width: '100%', minHeight: '46rem', alignContent: 'start' });

// The panel opens under the bell toward the start, as it does at the end of the Header.
export const end = style({ display: 'flex', justifyContent: 'end', width: '26rem' });
