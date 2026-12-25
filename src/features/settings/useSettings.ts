import { useState, useEffect, useCallback } from 'react';
import { HostSettings, WallpaperId } from '../desktop/types';

const STORAGE_KEY = 'webos_settings_v1';

const DEFAULT_SETTINGS: HostSettings = {
  wallpaper: '/wallpapers/blue_dragon_wallpaper_1920x1080_v3.webp',
  displayScale: 1.2,
  theme: 'dark',
  autoCaptureMouse: true,
  volume: 80,
  isMuted: false,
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

function readStorage(): HostSettings {
  const storage = getLocalStorage();
  if (!storage) return DEFAULT_SETTINGS;
  try {
    const stored = storage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      // Migrate legacy 1.0 scale to 120% (1.2) default
      if (parsed.displayScale === 1 && !parsed._customScaleSet) {
        parsed.displayScale = 1.2;
      }
      return { ...DEFAULT_SETTINGS, ...parsed };
    }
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
    console.warn('Failed to persist WebOS settings to localStorage:', e);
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

  const setWallpaper = useCallback((wallpaper: WallpaperId) => {
    notify({ ...activeSettings, wallpaper });
  }, []);

  const setDisplayScale = useCallback((scale: number) => {
    notify({ ...activeSettings, displayScale: scale, _customScaleSet: true } as any);
  }, []);

  const setTheme = useCallback((theme: 'dark' | 'midnight') => {
    notify({ ...activeSettings, theme });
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

  const resetSettings = useCallback(() => {
    notify(DEFAULT_SETTINGS);
  }, []);

  return {
    settings,
    setWallpaper,
    setDisplayScale,
    setTheme,
    setAutoCaptureMouse,
    setVolume,
    setIsMuted,
    resetSettings,
  };
}
