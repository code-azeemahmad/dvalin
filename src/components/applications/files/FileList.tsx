import React, { useEffect, useRef } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { describeSize, FileItem, SortKey, Sorting } from '@/features/files/files';
import { RenameField } from '@/components/shared/RenameField';
import { FileThumbnail } from './FileThumbnail';

interface FileListProps {
  items: readonly FileItem[];
  selectedId: string | null;
  renamingId: string | null;
  isGrid: boolean;
  sorting: Sorting;
  onSort: (key: SortKey) => void;
  onSelect: (id: string) => void;
  onOpen: (item: FileItem) => void;
  onMenu: (item: FileItem, event: React.MouseEvent) => void;
  onRenamed: (item: FileItem, title: string | null) => void;
}

const COLUMNS: readonly { key: SortKey; label: string; className: string }[] = [
  { key: 'name', label: 'Name', className: 'min-w-0 flex-1' },
  { key: 'kind', label: 'Kind', className: 'w-24' },
  { key: 'size', label: 'Size', className: 'w-24' },
];

/** How many files stand next to each other. */
function countColumns(list: HTMLElement): number {
  const files = Array.from(list.children) as HTMLElement[];
  const next = files.findIndex(({ offsetTop }) => offsetTop !== files[0].offsetTop);
  return next === -1 ? files.length : next;
}

function getStep(key: string, columns: number): number {
  switch (key) {
    case 'ArrowRight': return 1;
    case 'ArrowLeft': return -1;
    case 'ArrowDown': return columns;
    case 'ArrowUp': return -columns;
    default: return 0;
  }
}

export const FileList: React.FC<FileListProps> = (props) => {
  const { items, selectedId, renamingId, isGrid, sorting, onSort, onSelect, onOpen, onMenu, onRenamed } = props;
  const listRef = useRef<HTMLUListElement>(null);
  const isMovingRef = useRef<boolean>(false);
  const tabId = items.some(({ id }) => id === selectedId) ? selectedId : items[0]?.id;

  useEffect(() => {
    if (!isMovingRef.current) return;
    isMovingRef.current = false;
    listRef.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus();
  }, [selectedId]);

  const wasRenamingRef = useRef<boolean>(false);
  useEffect(() => {
    if (wasRenamingRef.current && renamingId === null) listRef.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus();
    wasRenamingRef.current = renamingId !== null;
  }, [renamingId]);

  const handleKeyDown = (event: React.KeyboardEvent): void => {
    if (!listRef.current || items.length === 0) return;
    const step = getStep(event.key, isGrid ? countColumns(listRef.current) : 1);
    const isSideways = event.key === 'ArrowLeft' || event.key === 'ArrowRight';
    if (step === 0 || (!isGrid && isSideways)) return;
    event.preventDefault();
    const index = items.findIndex(({ id }) => id === selectedId);
    const next = items[index === -1 ? 0 : index + step];
    if (!next) return;
    isMovingRef.current = true;
    onSelect(next.id);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {!isGrid && (
        <div className="flex shrink-0 items-center gap-3 border-b border-tide-line px-4 text-[11px] text-tide-mist">
          {COLUMNS.map(({ key, label, className }) => (
            <button key={key} type="button" onClick={() => onSort(key)} className={`flex cursor-pointer items-center gap-1 py-1.5 text-left hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-tide-glow ${className}`}>
              {label}
              {sorting.key === key && (sorting.isDescending ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
            </button>
          ))}
        </div>
      )}
      <ul
        ref={listRef}
        role="listbox"
        aria-label="Files"
        onKeyDown={handleKeyDown}
        className={`min-h-0 flex-1 content-start overflow-y-auto p-2.5 ${isGrid ? 'grid grid-cols-[repeat(auto-fill,minmax(112px,1fr))] gap-1.5' : 'space-y-0.5'}`}
      >
        {items.map((item) => {
          const isSelected = item.id === selectedId;
          return (
            <li
              key={item.id}
              role="option"
              aria-selected={isSelected}
              aria-label={item.name}
              tabIndex={item.id === tabId ? 0 : -1}
              onClick={() => onSelect(item.id)}
              onDoubleClick={() => onOpen(item)}
              onContextMenu={(event) => onMenu(item, event)}
              className={`cursor-pointer rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-tide-glow ${isSelected ? 'bg-tide-bar text-white' : 'hover:bg-white/5'} ${
                isGrid ? 'flex h-[116px] flex-col items-center gap-2 p-2' : 'flex h-9 items-center gap-3 px-2'
              }`}
            >
              <span className={`flex shrink-0 items-center justify-center ${isGrid ? 'h-[62px] w-24' : 'w-9'}`}>
                <FileThumbnail item={item} isLarge={isGrid} />
              </span>
              {renamingId === item.id ? (
                <RenameField title={item.name} onDone={(title) => onRenamed(item, title)} />
              ) : (
                <span title={item.name} className={`font-mono text-xs ${isGrid ? 'line-clamp-2 w-full break-words text-center text-[11px] leading-tight' : 'min-w-0 flex-1 truncate'}`}>
                  {item.name}
                </span>
              )}
              {!isGrid && (
                <>
                  <span className="w-24 text-xs text-tide-mist">{item.kind}</span>
                  <span className="w-24 text-xs tabular-nums text-tide-mist">{describeSize(item)}</span>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};
