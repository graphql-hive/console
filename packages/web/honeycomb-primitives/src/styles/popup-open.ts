/**
 * Matches a trigger while the menu, popover or select it opened is showing. Not `[data-popup-open]`:
 * Base UI also puts that on a tooltip's trigger, so a control would look open while its tip shows.
 */
export const popupOpen = '[aria-expanded="true"]';
