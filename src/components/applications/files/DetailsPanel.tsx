import React from 'react';
import { describeSize, FileItem } from '@/features/files/files';
import { PLAIN_BUTTON, PRIMARY_BUTTON } from '@/components/shared/styles';
import type { MenuAction } from './ContextMenu';
import { FileThumbnail } from './FileThumbnail';

const PREVIEW_CHARACTERS = 600;

const Preview: React.FC<{ item: FileItem }> = ({ item }) => {
  if (item.type !== 'document') {
    return (
      <div className="flex h-32 items-center justify-center">
        <FileThumbnail item={item} isLarge />
      </div>
    );
  }
  return (
    <pre className="h-44 overflow-hidden rounded-lg border border-black bg-porcelain p-2.5 font-mono text-[7px] leading-[1.5] text-ink">
      {item.document.content.slice(0, PREVIEW_CHARACTERS) || 'This document is empty.'}
    </pre>
  );
};

/** The first action is the one a double-click does. */
export const DetailsPanel: React.FC<{ item: FileItem; actions: readonly MenuAction[] }> = ({ item, actions }) => (
  <aside aria-label="Details" className="files-details w-56 shrink-0 overflow-y-auto border-l border-tide-line bg-tide-abyss p-3.5">
    <Preview item={item} />
    <h2 className="mt-3 break-words font-mono text-xs font-bold text-white">{item.name}</h2>
    <p className="mt-0.5 text-[11px] text-tide-mist">
      {item.kind}, {describeSize(item)}
    </p>
    <div className="mt-3.5 flex flex-col gap-1.5">
      {actions.map(({ label, onChoose }, index) => (
        <button key={label} type="button" onClick={onChoose} className={index === 0 ? PRIMARY_BUTTON : PLAIN_BUTTON}>
          {label}
        </button>
      ))}
    </div>
  </aside>
);
