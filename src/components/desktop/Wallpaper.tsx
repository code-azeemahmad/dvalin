import React, { useEffect, useState } from 'react';
import { resolveAssetPath } from '@/utils/assetPath';

const FADE_MS = 400;
/** The old picture leaves only after the new one hides it completely. */
const MARGIN_MS = 100;

interface Layer {
  id: number;
  url: string;
  isVisible: boolean;
}

/** Puts a new wallpaper on top, unseen until it is ready. One that was still loading is given up. */
function addLayer(layers: readonly Layer[], url: string): readonly Layer[] {
  const visible = layers.filter(({ isVisible }) => isVisible);
  if (visible[visible.length - 1]?.url === url) return visible;
  return [...visible, { id: Math.max(-1, ...layers.map(({ id }) => id)) + 1, url, isVisible: false }];
}

interface WallpaperProps {
  url: string;
  isBlurred: boolean;
}

/** The picture behind the desktop. A new one appears in one piece: the old one stays until it is loaded and decoded. */
export const Wallpaper: React.FC<WallpaperProps> = ({ url, isBlurred }) => {
  const [layers, setLayers] = useState<readonly Layer[]>(() => addLayer([], url));

  useEffect(() => setLayers((before) => (before[before.length - 1]?.url === url ? before : addLayer(before, url))), [url]);

  const isCovered = layers.length > 1 && layers[layers.length - 1].isVisible;
  useEffect(() => {
    if (!isCovered) return;
    const timer = setTimeout(() => setLayers((before) => (before[before.length - 1]?.isVisible ? before.slice(-1) : before)), FADE_MS + MARGIN_MS);
    return () => clearTimeout(timer);
  }, [isCovered, layers]);

  const show = async (image: HTMLImageElement, id: number): Promise<void> => {
    try {
      await image.decode?.();
    } catch {
      // It has loaded, so the browser can still draw it
    }
    setLayers((before) => before.map((layer) => (layer.id === id ? { ...layer, isVisible: true } : layer)));
  };

  return (
    <div data-testid="wallpaper" aria-hidden="true" className={`pointer-events-none absolute inset-0 overflow-hidden ${isBlurred ? 'scale-105 blur-md' : ''}`}>
      {layers.map(({ id, url: layerUrl, isVisible }) => (
        <img
          key={id}
          src={resolveAssetPath(layerUrl)}
          alt=""
          draggable={false}
          onLoad={(event) => void show(event.currentTarget, id)}
          onError={() => setLayers((before) => before.filter((layer) => layer.id !== id))}
          // An animation, not a transition: a picture that is ready at once has no earlier style to change from
          style={{ animationDuration: `${FADE_MS}ms` }}
          className={`absolute inset-0 h-full w-full object-cover ${isVisible ? 'animate-[fade-in_ease-out] opacity-100 motion-reduce:animate-none' : 'opacity-0'}`}
        />
      ))}
    </div>
  );
};
