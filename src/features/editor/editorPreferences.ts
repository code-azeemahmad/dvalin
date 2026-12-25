import { useCallback, useState } from 'react';

const PREFERENCES_KEY = 'webos_editor_preferences_v1';
export const FONT_SIZES = [11, 12, 13, 15, 17, 20] as const;

export interface EditorPreferences {
  isPaper: boolean;
  isWrapped: boolean;
  isListOpen: boolean;
  fontSize: number;
}

const DEFAULTS: EditorPreferences = { isPaper: false, isWrapped: true, isListOpen: true, fontSize: 13 };

function readPreferences(): EditorPreferences {
  try {
    const stored = JSON.parse(window.localStorage.getItem(PREFERENCES_KEY) ?? '{}') as Partial<EditorPreferences> | null;
    const isKnownSize = FONT_SIZES.some((size) => size === stored?.fontSize);
    return { ...DEFAULTS, ...stored, ...(!isKnownSize && { fontSize: DEFAULTS.fontSize }) };
  } catch {
    return DEFAULTS; // Unreadable storage
  }
}

export function useEditorPreferences(): [EditorPreferences, (change: Partial<EditorPreferences>) => void] {
  const [preferences, setPreferences] = useState<EditorPreferences>(readPreferences);
  const change = useCallback(
    (next: Partial<EditorPreferences>) => {
      const updated = { ...preferences, ...next };
      setPreferences(updated);
      try {
        window.localStorage.setItem(PREFERENCES_KEY, JSON.stringify(updated));
      } catch {
        // Storage is full or blocked: the choice lasts until the editor closes
      }
    },
    [preferences]
  );
  return [preferences, change];
}
