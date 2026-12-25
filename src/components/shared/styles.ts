/** Class names shared by the apps, so their controls look and behave the same. */
export const FOCUS_RING = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tide-glow';

const BUTTON = `inline-flex shrink-0 cursor-pointer whitespace-nowrap items-center justify-center gap-2 rounded-lg px-3 py-1.5 text-xs font-bold disabled:cursor-default disabled:opacity-45 ${FOCUS_RING}`;

export const PRIMARY_BUTTON = `${BUTTON} bg-accent text-ink enabled:hover:brightness-110`;
export const PLAIN_BUTTON = `${BUTTON} border border-tide-line bg-tide-bar text-white enabled:hover:bg-tide-line`;
export const DANGER_BUTTON = `${BUTTON} bg-[#b3261e] text-white enabled:hover:bg-[#c8362d]`;

export const TEXT_FIELD =
  'min-w-0 select-text rounded-lg border border-tide-line bg-tide-abyss px-3 py-1.5 text-xs text-white outline-none placeholder:text-tide-mist focus:border-tide-glow';
