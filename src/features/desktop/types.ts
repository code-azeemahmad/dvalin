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
  isMaximized: boolean;
  position: WindowPosition;
  size: WindowSize;
  minSize: WindowSize;
  zIndex: number;
  isFocused: boolean;
  /** What the app was asked to show. A new object is made for every request. */
  document?: { id: string };
  prevPosition?: WindowPosition;
  prevSize?: WindowSize;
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
  defaultPosition?: WindowPosition;
  isSingleton?: boolean;
  target?: AppTarget;
  guestCommand?: string;
  requiresGuestRunning?: boolean;
}

export type WallpaperId = 'slate-mesh' | 'deep-cosmos' | 'cyber-terminal' | 'aurora-borealis' | (string & {});

export interface WallpaperOption {
  id: WallpaperId;
  name: string;
  className: string;
  previewColor: string;
  description: string;
}

export interface HostSettings {
  wallpaper: WallpaperId;
  displayScale: number;
  theme: 'dark' | 'midnight';
  autoCaptureMouse: boolean;
  /** 0 to 100 */
  volume: number;
  isMuted: boolean;
}
