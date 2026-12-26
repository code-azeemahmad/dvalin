import { FOCUS_RING } from '@/components/shared/styles';

/** Black outlines and hard shadows, like a printed guestbook. The colours follow the theme. */
export const CARD = 'border-2 border-black bg-porcelain text-ink shadow-[4px_4px_0_#000]';

const BUTTON = `inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap border-2 border-black px-3 py-1.5 font-mono text-xs font-bold shadow-[3px_3px_0_#000] enabled:hover:brightness-110 enabled:active:translate-x-0.5 enabled:active:translate-y-0.5 enabled:active:shadow-[1px_1px_0_#000] disabled:cursor-default disabled:opacity-50 ${FOCUS_RING}`;
export const PAPER_BUTTON = `${BUTTON} bg-porcelain text-ink`;
export const ACCENT_BUTTON = `${BUTTON} bg-accent text-ink`;
export const RED_BUTTON = `${BUTTON} bg-[#b3261e] text-white`;

export const PAPER_FIELD = `min-w-0 select-text border-2 border-black bg-white font-mono text-xs text-ink placeholder:text-ink/60 ${FOCUS_RING}`;

export const HEADER = 'shrink-0 border-b-2 border-black bg-tide-bar px-4';
