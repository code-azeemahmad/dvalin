export interface WindowPosition {
  x: number;
  y: number;
}

export interface WindowSize {
  width: number;
  height: number;
}

export interface WindowState {
  id: string;
  appId: string;
  title: string;
  iconName: string;
  isOpen: boolean;
  isMinimized: boolean;
  /** Covers the whole screen; position and size stay those to return to. */
  isMaximized: boolean;
  position: WindowPosition;
  size: WindowSize;
  minSize: WindowSize;
  zIndex: number;
  isFocused: boolean;
  /** What the app was asked to show. A new object is made for every request. */
  document?: { id: string };
}

export type AppCategory = 'system' | 'guest' | 'tools';
export type AppTarget = 'host' | 'guest';

export interface AppDefinition {
  id: string;
  title: string;
  iconName: string;
  category: AppCategory;
  description: string;
  defaultSize: WindowSize;
  isSingleton?: boolean;
  target?: AppTarget;
  guestCommand?: string;
  requiresGuestRunning?: boolean;
  /** Kept in the code, but it cannot be opened. */
  isHidden?: boolean;
}

export interface HostSettings {
  /** The address of the picture */
  wallpaper: string;
  displayScale: number;
  /** Set once the user has chosen a scale */
  _customScaleSet?: boolean;
  autoCaptureMouse: boolean;
  /** 0 to 100 */
  volume: number;
  isMuted: boolean;
  /** Sounds of windows, menus and messages; music and games have their own */
  hasSystemSounds: boolean;
}
