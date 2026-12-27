import { useEffect, useRef, useState } from 'react';
import { preloadPictures } from './preloadPictures';

/** A slow connection does not keep anyone out: the rest loads behind the desktop. */
export const LONGEST_WAIT_MS = 8_000;

interface Preload {
  /** From 0 to 1. */
  loaded: number;
  /** Everything is here, or the wait is over. */
  isReady: boolean;
}

/** Loads the pictures of the desktop as soon as the page opens. */
export function usePreload(wallpaper: string): Preload {
  const [loaded, setLoaded] = useState<number>(0);
  const [isReady, setIsReady] = useState<boolean>(false);
  const firstWallpaperRef = useRef<string>(wallpaper);

  useEffect(() => {
    let isMounted = true;
    const finish = (): void => {
      if (isMounted) setIsReady(true);
    };
    const timer = setTimeout(finish, LONGEST_WAIT_MS);
    void preloadPictures(firstWallpaperRef.current, (part) => {
      if (isMounted) setLoaded(part);
    }).then(finish);
    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, []);

  return { loaded: isReady ? 1 : loaded, isReady };
}
