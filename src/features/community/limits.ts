/** Shared by the write form and the server, so both agree on what fits. */
export const MAX_NAME_LENGTH = 40;
export const MAX_MESSAGE_LENGTH = 500;

/** Counts what people see as one character more fairly than `length`, which counts most emoji twice. */
export const countCharacters = (text: string): number => Array.from(text).length;
