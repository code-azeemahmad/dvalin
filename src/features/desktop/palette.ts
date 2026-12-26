/** The colours of the whole desktop, from the darkest surface to the lightest text. */
export interface Palette {
  abyss: string;
  deep: string;
  bar: string;
  line: string;
  glow: string;
  mist: string;
  ice: string;
  porcelain: string;
  ink: string;
  accent: string;
}

/** Dragon Tide. Components get these colours from `index.css`; this copy is for code that draws without CSS, like the Terminal. */
export const PALETTE: Palette = {
  abyss: '#041019', deep: '#071c29', bar: '#0b3349', line: '#1d5570', glow: '#43b3cf',
  mist: '#93bdca', ice: '#d3f1f7', porcelain: '#e8eee4', ink: '#15202b', accent: '#ffffff',
};
