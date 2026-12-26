import React from 'react';
import type { ContactId } from '@/features/messages/types';
import { PixelArt } from '@/components/shared/PixelArt';
import { PORTRAITS } from './portraits';

export const Portrait: React.FC<{ id: ContactId; className?: string }> = ({ id, className = '' }) => {
  const { background, colors, rows } = PORTRAITS[id];
  return <PixelArt colors={colors} rows={rows} className={`shrink-0 rounded-full border-2 border-black ${className}`} style={{ backgroundColor: background }} />;
};
