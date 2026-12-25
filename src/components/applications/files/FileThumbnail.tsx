import React from 'react';
import type { FileItem } from '@/features/files/files';
import { PixelIcon } from '@/components/shared/PixelIcon';
import { resolveAssetPath } from '@/utils/assetPath';
import { Disc } from '../music/Disc';

export const FileThumbnail: React.FC<{ item: FileItem; isLarge?: boolean }> = ({ item, isLarge = false }) => {
  if (item.type === 'picture') {
    const size = isLarge ? 'h-full w-full rounded-lg' : 'h-6 w-9 rounded';
    return <img src={resolveAssetPath(item.wallpaper.url)} alt={item.name} loading="lazy" draggable={false} className={`${size} border border-black object-cover`} />;
  }
  if (item.type === 'track') return <Disc color={item.track.color} isSpinning={false} className={isLarge ? 'h-14 w-14' : 'h-6 w-6'} />;
  return (
    <span className={`flex items-center justify-center border border-black/40 bg-porcelain ${isLarge ? 'h-14 w-14 rounded-xl' : 'h-6 w-6 rounded'}`}>
      <PixelIcon name="note" className={isLarge ? 'h-10 w-10' : 'h-5 w-5'} />
    </span>
  );
};
