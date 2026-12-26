import React, { useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { FileText, Image, LayoutGrid, List, LucideIcon, Music, Plus, Search, Trash2 } from 'lucide-react';
import { useWindowManager } from '@/features/desktop/WindowContext';
import { getDocumentStore } from '@/features/editor/documentStore';
import { FileItem, getFiles, Place, PLACES, selectFiles, SortKey, Sorting } from '@/features/files/files';
import { getDisplayScale, useSettings } from '@/features/settings/useSettings';
import { playSound } from '@/features/sound/systemSounds';
import { Notice, NoticeContent } from '@/components/shared/Notice';
import { FOCUS_RING, PLAIN_BUTTON, TEXT_FIELD } from '@/components/shared/styles';
import { ContextMenu, MenuAction } from './files/ContextMenu';
import { DetailsPanel } from './files/DetailsPanel';
import { FileList } from './files/FileList';

const PLACE_ICONS: Record<Place, LucideIcon> = { Documents: FileText, Pictures: Image, Music };
const PLACE_BUTTON = `flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left font-mono text-xs ${FOCUS_RING}`;

const ViewButton: React.FC<{ label: string; isPressed: boolean; onClick: () => void; children: React.ReactNode }> = ({ label, isPressed, onClick, children }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    aria-pressed={isPressed}
    onClick={onClick}
    className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-white hover:bg-white/15 ${FOCUS_RING} ${isPressed ? 'bg-white/20' : ''}`}
  >
    {children}
  </button>
);

export const FileExplorerApp: React.FC = () => {
  const { openWindow } = useWindowManager();
  const { settings, setWallpaper } = useSettings();
  const store = getDocumentStore();
  const { documents, trash } = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const [place, setPlace] = useState<Place>('Documents');
  const [search, setSearch] = useState<string>('');
  const [sorting, setSorting] = useState<Sorting>({ key: 'name', isDescending: false });
  const [isGrid, setIsGrid] = useState<boolean>(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [menu, setMenu] = useState<{ item: FileItem; position: { x: number; y: number } } | null>(null);
  const [notice, setNotice] = useState<NoticeContent | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const files = useMemo(() => getFiles(documents), [documents]);
  const items = useMemo(() => selectFiles(files, place, search, sorting), [files, place, search, sorting]);
  const selected = items.find(({ id }) => id === selectedId);

  const getActions = (item: FileItem): MenuAction[] => {
    if (item.type === 'track') return [{ label: 'Put in the Music Player', onChoose: () => openWindow('music', item.track.id) }];
    if (item.type === 'picture') {
      const setAsWallpaper = (): void => {
        const previous = settings.wallpaper;
        setWallpaper(item.wallpaper.url);
        setNotice({ text: `${item.name} is now your wallpaper`, undo: () => setWallpaper(previous) });
      };
      return [{ label: 'Set as wallpaper', onChoose: setAsWallpaper }];
    }
    const { id, title, isBuiltIn, isEdited } = item.document;
    const actions: MenuAction[] = [
      { label: 'Open', onChoose: () => openWindow('text-editor', id) },
      { label: 'Rename', onChoose: () => setRenamingId(item.id) },
    ];
    const remove = (): void => {
      const undo = store.remove(id);
      playSound('throwAway');
      setNotice({ text: `${title} is in the Trash`, undo });
    };
    if (!isBuiltIn) actions.push({ label: 'Delete', onChoose: remove });
    else if (isEdited) actions.push({ label: 'Restore the original', onChoose: () => setNotice({ text: `Restored the original ${title}`, undo: store.restoreOriginal(id) }) });
    return actions;
  };

  const choose = (item: FileItem, label: string): void => getActions(item).find((action) => action.label === label)?.onChoose();
  const open = (item: FileItem): void => getActions(item)[0].onChoose();

  const createDocument = (): void => {
    setPlace('Documents');
    setSearch('');
    const id = `document:${store.create()}`;
    setSelectedId(id);
    setRenamingId(id);
  };

  const openMenu = (item: FileItem, event: React.MouseEvent): void => {
    event.preventDefault();
    const root = rootRef.current?.getBoundingClientRect();
    if (!root) return;
    const scale = getDisplayScale();
    setSelectedId(item.id);
    setMenu({ item, position: { x: (event.clientX - root.left) / scale, y: (event.clientY - root.top) / scale } });
  };

  const handleKeyDown = (event: React.KeyboardEvent): void => {
    if (!selected || !(event.target instanceof HTMLElement) || event.target.getAttribute('role') !== 'option') return;
    if (event.key === 'Enter') open(selected);
    else if (event.key === 'F2') choose(selected, 'Rename');
    else if (event.key === 'Delete') choose(selected, 'Delete');
    else return;
    event.preventDefault();
  };

  const sort = (key: SortKey): void => setSorting({ key, isDescending: sorting.key === key && !sorting.isDescending });

  return (
    <div ref={rootRef} onKeyDown={handleKeyDown} className="files relative flex h-full w-full select-none flex-col overflow-hidden bg-tide-deep text-tide-ice">
      <div className="flex h-11 shrink-0 items-center gap-2 border-b border-tide-line bg-tide-bar px-3">
        <h1 className="min-w-0 flex-1 truncate font-mono text-xs font-bold text-white">{search.trim() ? 'Search in all places' : place}</h1>
        <label className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-tide-mist" aria-hidden="true" />
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search" aria-label="Search files" className={`${TEXT_FIELD} h-7 w-44 pl-8`} />
        </label>
        <select
          value={sorting.key}
          aria-label="Sort by"
          onChange={(event) => setSorting({ key: event.target.value as SortKey, isDescending: false })}
          className={`h-7 cursor-pointer rounded-lg border border-tide-line bg-tide-abyss px-1.5 text-xs text-tide-ice ${FOCUS_RING}`}
        >
          <option value="name">Sort by name</option>
          <option value="kind">Sort by kind</option>
          <option value="size">Sort by size</option>
        </select>
        <ViewButton label="Show as icons" isPressed={isGrid} onClick={() => setIsGrid(true)}><LayoutGrid className="h-4 w-4" /></ViewButton>
        <ViewButton label="Show as a list" isPressed={!isGrid} onClick={() => setIsGrid(false)}><List className="h-4 w-4" /></ViewButton>
      </div>

      <div className="flex min-h-0 flex-1">
        <nav aria-label="Places" className="flex w-44 shrink-0 flex-col gap-1 border-r border-tide-line bg-tide-abyss p-2">
          {PLACES.map((name) => {
            const Icon = PLACE_ICONS[name];
            const isCurrent = name === place && !search.trim();
            return (
              <button
                key={name}
                type="button"
                aria-current={isCurrent || undefined}
                onClick={() => {
                  setPlace(name);
                  setSearch('');
                }}
                className={`${PLACE_BUTTON} ${isCurrent ? 'bg-tide-bar font-bold text-white' : 'hover:bg-white/5'}`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${isCurrent ? 'text-accent' : 'text-tide-glow'}`} aria-hidden="true" />
                {name}
              </button>
            );
          })}
          <button type="button" onClick={() => openWindow('trash')} className={`${PLACE_BUTTON} hover:bg-white/5`}>
            <Trash2 className="h-4 w-4 shrink-0 text-tide-glow" aria-hidden="true" />
            Trash
            {trash.length > 0 && <span className="ml-auto text-tide-mist">{trash.length}</span>}
          </button>
          <button type="button" onClick={createDocument} className={`${PLAIN_BUTTON} mt-auto`}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New document
          </button>
        </nav>

        {items.length === 0 ? (
          <p className="flex flex-1 items-center justify-center p-6 text-center text-xs text-tide-mist">
            Nothing is called &ldquo;{search.trim()}&rdquo;. Try fewer letters.
          </p>
        ) : (
          <FileList
            items={items}
            selectedId={selectedId}
            renamingId={renamingId}
            isGrid={isGrid}
            sorting={sorting}
            onSort={sort}
            onSelect={setSelectedId}
            onOpen={open}
            onMenu={openMenu}
            onRenamed={(item, title) => {
              setRenamingId(null);
              if (title !== null && title !== item.name && item.type === 'document') store.update(item.document.id, { title });
            }}
          />
        )}
        {selected && <DetailsPanel item={selected} actions={getActions(selected)} />}
      </div>

      <div className="flex h-7 shrink-0 items-center border-t border-tide-line bg-tide-bar px-3 text-[11px]">
        {items.length} {items.length === 1 ? 'file' : 'files'}
      </div>

      {menu && <ContextMenu position={menu.position} actions={getActions(menu.item)} onClose={() => setMenu(null)} />}
      {notice && <Notice notice={notice} onClose={() => setNotice(null)} />}
    </div>
  );
};
