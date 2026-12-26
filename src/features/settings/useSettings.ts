import { useState, useEffect, useCallback } from 'react';
import { HostSettings } from '../desktop/types';
import { DEFAULT_WALLPAPER } from '../desktop/wallpapers';

const STORAGE_KEY = 'webos_settings_v1';

export const DISPLAY_SCALES = [1, 1.1, 1.2] as const;
/** Offered by earlier versions. */
const REMOVED_SCALE = 1.25;

const DEFAULT_SETTINGS: HostSettings = {
  wallpaper: DEFAULT_WALLPAPER,
  displayScale: 1,
  autoCaptureMouse: true,
  volume: 80,
  isMuted: false,
  hasSystemSounds: true,
};

function getLocalStorage(): Storage | null {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  if (typeof localStorage !== 'undefined' && localStorage) {
    return localStorage;
  }
  return null;
}

function readScale({ displayScale, _customScaleSet }: Partial<Record<keyof HostSettings, unknown>>): number {
  // Earlier versions stored their own default scale; only a scale the user chose is kept
  if (!_customScaleSet || typeof displayScale !== 'number') return DEFAULT_SETTINGS.displayScale;
  return displayScale === REMOVED_SCALE ? 1.2 : displayScale;
}

/** Accepts settings saved by earlier versions, which also had a theme. */
function upgradeSettings({ theme: _theme, ...stored }: Partial<Record<keyof HostSettings | 'theme', unknown>>): HostSettings {
  const { wallpaper } = stored;
  // The backgrounds of the old themes had names instead of addresses
  const isAddress = typeof wallpaper === 'string' && /[/.]/.test(wallpaper);
  return {
    ...DEFAULT_SETTINGS,
    ...(stored as Partial<HostSettings>),
    wallpaper: isAddress ? wallpaper : DEFAULT_SETTINGS.wallpaper,
    displayScale: readScale(stored),
  };
}

function readStorage(): HostSettings {
  const storage = getLocalStorage();
  if (!storage) return DEFAULT_SETTINGS;
  try {
    const stored = storage.getItem(STORAGE_KEY);
    if (stored) return upgradeSettings(JSON.parse(stored) ?? {});
  } catch {
    // Fallback if corrupted
  }
  return DEFAULT_SETTINGS;
}

let activeSettings: HostSettings = readStorage();
type SettingsListener = (settings: HostSettings) => void;
const listeners = new Set<SettingsListener>();

function notify(newSettings: HostSettings) {
  activeSettings = newSettings;
  try {
    const storage = getLocalStorage();
    if (storage) {
      storage.setItem(STORAGE_KEY, JSON.stringify(newSettings));
    }
  } catch (e) {
    console.warn('Failed to keep the settings to localStorage:', e);
  }
  listeners.forEach((l) => l(newSettings));
}

// Listen for storage events from other tabs
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY || e.key === null) {
      const updated = readStorage();
      activeSettings = updated;
      listeners.forEach((l) => l(updated));
    }
  });
}

/** For code that needs the current scale at the moment of an event. */
export function getDisplayScale(): number {
  return activeSettings.displayScale;
}

/** From 0 to 1, for the sounds of the OS itself. */
export function getSystemLoudness(): number {
  const { volume, isMuted, hasSystemSounds } = activeSettings;
  return isMuted || !hasSystemSounds ? 0 : volume / 100;
}

export function useSettings() {
  const [settings, setSettings] = useState<HostSettings>(() => {
    // If localStorage was cleared (e.g. in test beforeEach)
    const storage = getLocalStorage();
    if (storage && !storage.getItem(STORAGE_KEY)) {
      activeSettings = DEFAULT_SETTINGS;
    } else {
      activeSettings = readStorage();
    }
    return activeSettings;
  });

  useEffect(() => {
    const handleUpdate: SettingsListener = (updated) => {
      setSettings(updated);
    };
    listeners.add(handleUpdate);
    // Synchronize if activeSettings changed before listener was registered
    if (settings !== activeSettings) {
      setSettings(activeSettings);
    }
    return () => {
      listeners.delete(handleUpdate);
    };
  }, [settings]);

  const setWallpaper = useCallback((wallpaper: string) => {
    notify({ ...activeSettings, wallpaper });
  }, []);

  const setDisplayScale = useCallback((scale: number) => {
    notify({ ...activeSettings, displayScale: scale, _customScaleSet: true });
  }, []);

  const setAutoCaptureMouse = useCallback((autoCaptureMouse: boolean) => {
    notify({ ...activeSettings, autoCaptureMouse });
  }, []);

  const setVolume = useCallback((volume: number) => {
    notify({ ...activeSettings, volume });
  }, []);

  const setIsMuted = useCallback((isMuted: boolean) => {
    notify({ ...activeSettings, isMuted });
  }, []);

  const setHasSystemSounds = useCallback((hasSystemSounds: boolean) => {
    notify({ ...activeSettings, hasSystemSounds });
  }, []);

  const resetSettings = useCallback(() => {
    notify(DEFAULT_SETTINGS);
  }, []);

  return {
    settings,
    setWallpaper,
    setDisplayScale,
    setAutoCaptureMouse,
    setVolume,
    setIsMuted,
    setHasSystemSounds,
    resetSettings,
  };
}
