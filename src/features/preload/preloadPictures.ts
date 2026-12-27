import { WALLPAPERS } from '@/features/desktop/wallpapers';
import { SOCIAL_LINKS } from '@/components/retro/MySocialsModal';
import { resolveAssetPath } from '@/utils/assetPath';

interface Picture {
  url: string;
  bytes: number;
}

/** About the size of one social icon. */
const ICON_BYTES = 7_500;
/** For a wallpaper that is not in the list. */
const UNKNOWN_BYTES = 100_000;

/** Kept, so the browser keeps the files too. They are not decoded: that would take about 8 MB each. */
const pictures = new Map<string, Promise<HTMLImageElement | null>>();

/** Loads a picture once. A picture that fails gives null, and may be tried again. */
function loadPicture(url: string): Promise<HTMLImageElement | null> {
  const known = pictures.get(url);
  if (known) return known;
  const loading = new Promise<HTMLImageElement | null>((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => {
      pictures.delete(url);
      resolve(null);
    };
    image.src = url;
  });
  pictures.set(url, loading);
  return loading;
}

/** Every picture of the desktop, the current wallpaper first. The icons of the apps are drawn in code. */
export function listPictures(currentWallpaper: string): readonly Picture[] {
  const wallpapers = WALLPAPERS.map(({ url, bytes }) => ({ url: resolveAssetPath(url), bytes }));
  const currentUrl = resolveAssetPath(currentWallpaper);
  const current = wallpapers.find(({ url }) => url === currentUrl) ?? { url: currentUrl, bytes: UNKNOWN_BYTES };
  return [
    current,
    ...SOCIAL_LINKS.map(({ iconSrc }) => ({ url: iconSrc, bytes: ICON_BYTES })),
    ...wallpapers.filter(({ url }) => url !== currentUrl),
  ];
}

/** Loads the current wallpaper, then everything else. Reports the loaded part, from 0 to 1; a failed picture counts too. */
export async function preloadPictures(currentWallpaper: string, onProgress: (part: number) => void): Promise<void> {
  const [current, ...others] = listPictures(currentWallpaper);
  const total = others.reduce((sum, { bytes }) => sum + bytes, current.bytes);
  let done = 0;
  const load = async ({ url, bytes }: Picture): Promise<void> => {
    await loadPicture(url);
    done += bytes;
    onProgress(done / total);
  };
  await load(current);
  await Promise.all(others.map(load));
}
