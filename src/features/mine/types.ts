export type Gem = 'copper' | 'silver' | 'ruby' | 'mithril';

/** Stone turns into cracked and then crumbling stone while it is dug. */
export type Tile = 'open' | 'earth' | 'stone' | 'cracked' | 'crumbling' | 'boulder' | 'lava' | 'flask' | Gem;

export type Row = readonly Tile[];

export type Direction = 'up' | 'down' | 'left' | 'right';

export interface Action {
  kind: 'move' | 'dig';
  direction: Direction;
  /** In ticks */
  elapsed: number;
  total: number;
}

/** A boulder with nothing under it: it shakes first, then falls. */
export interface LooseBoulder {
  x: number;
  y: number;
  /** Since it came loose */
  ticks: number;
}

export type LostTo = 'dark' | 'boulder' | 'lava';

export interface Run {
  seed: number;
  status: 'playing' | 'banked' | 'lost';
  lostTo: LostTo | null;
  /** From the surface down, as far as the mine has been made */
  rows: readonly Row[];
  /** The tile Dvalin is in, or on his way to. y is also the depth in metres. */
  x: number;
  y: number;
  /** The tile he comes from, for drawing */
  fromX: number;
  fromY: number;
  facing: Direction;
  action: Action | null;
  light: number;
  haul: number;
  deepest: number;
  loose: readonly LooseBoulder[];
}
