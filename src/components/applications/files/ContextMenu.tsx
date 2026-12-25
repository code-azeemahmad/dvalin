import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';

export interface MenuAction {
  label: string;
  onChoose: () => void;
}

interface ContextMenuProps {
  /** Inside the app, in its own units */
  position: { x: number; y: number };
  actions: readonly MenuAction[];
  onClose: () => void;
}

export const ContextMenu: React.FC<ContextMenuProps> = ({ position, actions, onClose }) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState(position);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useLayoutEffect(() => {
    const menu = menuRef.current;
    const app = menu?.offsetParent;
    if (!menu || !app) return;
    setPlace({
      x: Math.max(0, Math.min(position.x, app.clientWidth - menu.offsetWidth)),
      y: Math.max(0, Math.min(position.y, app.clientHeight - menu.offsetHeight)),
    });
  }, [position]);

  useEffect(() => {
    const returnTo = document.activeElement;
    menuRef.current?.querySelector('button')?.focus();
    const closeOutside = (event: MouseEvent): void => {
      if (!menuRef.current?.contains(event.target as Node)) onCloseRef.current();
    };
    document.addEventListener('mousedown', closeOutside, { capture: true });
    return () => {
      document.removeEventListener('mousedown', closeOutside, { capture: true });
      if (returnTo instanceof HTMLElement && returnTo.isConnected) returnTo.focus();
    };
  }, []);

  const handleKeyDown = (event: React.KeyboardEvent): void => {
    event.stopPropagation();
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (event.key === 'Escape') onClose();
    if (step === undefined) return;
    event.preventDefault();
    const buttons = Array.from(menuRef.current?.querySelectorAll('button') ?? []);
    const index = buttons.findIndex((button) => button === document.activeElement);
    buttons[(index + step + buttons.length) % buttons.length]?.focus();
  };

  return (
    <div
      ref={menuRef}
      role="menu"
      onKeyDown={handleKeyDown}
      style={{ left: place.x, top: place.y }}
      className="absolute z-20 w-48 rounded-lg border border-tide-line bg-tide-deep p-1.5 font-mono text-xs shadow-2xl shadow-black/60"
    >
      {actions.map(({ label, onChoose }) => (
        <button
          key={label}
          type="button"
          role="menuitem"
          onClick={() => {
            onClose();
            onChoose();
          }}
          className="block w-full cursor-pointer rounded-md px-3 py-1.5 text-left text-tide-ice hover:bg-accent hover:text-ink focus:bg-accent focus:text-ink focus:outline-none"
        >
          {label}
        </button>
      ))}
    </div>
  );
};
