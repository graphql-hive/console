import { style } from '@vanilla-extract/css';

const stage = style({ width: '100%', minHeight: '36rem', alignContent: 'start' });

// The panel opens under the megaphone toward the start, as it does at the end of the Header.
const end = style({ display: 'flex', justifyContent: 'end', width: '26rem' });

export const feedbackPanelPreviewStyles = { stage, end };
