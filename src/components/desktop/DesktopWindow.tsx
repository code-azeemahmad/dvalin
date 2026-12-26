import React, { useLayoutEffect, useRef } from 'react';
import { WindowState } from '@/features/desktop/types';
import { useWindowManager } from '@/features/desktop/WindowContext';
import { getLaunchPoint } from '@/features/desktop/launchPoint';
import { getDisplayScale } from '@/features/settings/useSettings';
import { changeSizeFrom, fadeAway, getDockPoint, growFrom, shrinkInto } from './windowMotion';
import {
  Minus,
  Square,
  Copy,
  X,
  Monitor,
  Terminal,
  Settings,
  Info,
  Layers,
  FileText,
  Folder,
  Calculator,
  Sliders,
  MessageSquare,
  Globe,
  Trash2,
  Music,
  Asterisk,
  BookHeart,
  Pickaxe,
  type LucideIcon,
} from 'lucide-react';

const ICONS: Record<string, LucideIcon> = {
  Monitor, Terminal, Settings, Info, FileText, Folder, Calculator, Sliders, MessageSquare, Globe, Trash2, Music, Asterisk, BookHeart, Pickaxe,
};

const CONTROL =
  'flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-tide-ice hover:bg-white/15 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-tide-glow';

interface DesktopWindowProps {
  windowState: WindowState;
  children: React.ReactNode;
}

export const DesktopWindow: React.FC<DesktopWindowProps> = ({
  windowState,
  children,
}) => {
  const {
    focusWindow,
    minimizeWindow,
    maximizeWindow,
    restoreWindow,
    closeWindow,
    moveWindow,
    resizeWindow,
  } = useWindowManager();

  const isDraggingRef = useRef(false);
  const dragStartPos = useRef({ x: 0, y: 0 });
  const windowStartPos = useRef({ x: 0, y: 0 });

  const isResizingRef = useRef(false);
  const resizeStartPos = useRef({ x: 0, y: 0 });
  const windowStartSize = useRef({ width: 0, height: 0 });

  // Handle Dragging
  const handleTitleBarMouseDown = (e: React.MouseEvent) => {
    // Keep keyboard focus in the window's content, e.g. the terminal, when its title bar is used
    e.preventDefault();
    if (windowState.isMaximized) return;
    if ((e.target as HTMLElement).closest('button')) return;

    focusWindow(windowState.id);
    isDraggingRef.current = true;
    dragStartPos.current = { x: e.clientX, y: e.clientY };
    windowStartPos.current = { ...windowState.position };

    // The pointer moves in screen pixels, the window in scaled units
    const scale = getDisplayScale();
    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (!isDraggingRef.current) return;
      const dx = (moveEvent.clientX - dragStartPos.current.x) / scale;
      const dy = (moveEvent.clientY - dragStartPos.current.y) / scale;
      moveWindow(
        windowState.id,
        windowStartPos.current.x + dx,
        windowStartPos.current.y + dy
      );
    };

    const handleMouseUp = () => {
      isDraggingRef.current = false;
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  // Handle Resizing
  const handleResizeMouseDown = (e: React.MouseEvent) => {
    if (windowState.isMaximized) return;
    e.stopPropagation();
    e.preventDefault();

    focusWindow(windowState.id);
    isResizingRef.current = true;
    resizeStartPos.current = { x: e.clientX, y: e.clientY };
    windowStartSize.current = { ...windowState.size };

    // The pointer moves in screen pixels, the window in scaled units
    const scale = getDisplayScale();
    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (!isResizingRef.current) return;
      const dw = (moveEvent.clientX - resizeStartPos.current.x) / scale;
      const dh = (moveEvent.clientY - resizeStartPos.current.y) / scale;
      resizeWindow(
        windowState.id,
        windowStartSize.current.width + dw,
        windowStartSize.current.height + dh
      );
    };

    const handleMouseUp = () => {
      isResizingRef.current = false;
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  // A closed or minimized window stays in the page, hidden, so its app keeps running
  const isVisible = windowState.isOpen && !windowState.isMinimized;
  const { id, appId, isMaximized, isFocused, position, size } = windowState;
  const frameRef = useRef<HTMLDivElement>(null);
  const lastRectRef = useRef<DOMRect | null>(null);
  const wasHiddenRef = useRef<boolean>(false);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const scale = getDisplayScale();
    if (isVisible) {
      const point = wasHiddenRef.current ? getDockPoint(appId) : getLaunchPoint();
      wasHiddenRef.current = false;
      return point ? growFrom(frame, point, scale) : undefined;
    }
    wasHiddenRef.current = true;
    // React has already hidden it: show it until it reaches the dock
    frame.style.display = 'flex';
    const hide = (): void => {
      frame.style.display = 'none';
    };
    const stop = shrinkInto(frame, getDockPoint(appId), scale, hide);
    return stop;
  }, [isVisible, appId]);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    const from = lastRectRef.current;
    if (frame && from?.width) return changeSizeFrom(frame, from, getDisplayScale());
  }, [isMaximized]);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!isFocused || !isVisible || !frame || frame.contains(document.activeElement)) return;
    // Apps mark the element that takes the keyboard
    frame.querySelector<HTMLElement>('[data-window-focus]')?.focus({ preventScroll: true });
  }, [isFocused, isVisible]);

  const toggleMaximized = (): void => {
    lastRectRef.current = frameRef.current?.getBoundingClientRect() ?? null;
    if (isMaximized) restoreWindow(id);
    else maximizeWindow(id);
  };

  const close = (): void => {
    if (frameRef.current) fadeAway(frameRef.current, () => closeWindow(id));
  };

  const Icon = ICONS[windowState.iconName] ?? Layers;

  return (
    <div
      ref={frameRef}
      id={`window-${id}`}
      role="dialog"
      aria-label={windowState.title}
      style={{
        display: isVisible ? 'flex' : 'none',
        zIndex: windowState.zIndex,
        ...(isMaximized
          ? { position: 'fixed', left: 0, top: 0, width: '100%', height: '100%' }
          : { position: 'absolute', left: position.x, top: position.y, width: size.width, height: size.height }),
      }}
      className={`flex select-none flex-col overflow-hidden bg-tide-deep text-tide-ice shadow-2xl ${
        isMaximized ? '' : `rounded-xl border ${isFocused ? 'border-tide-line shadow-black/60' : 'border-black/60 shadow-black/40'}`
      }`}
      onMouseDown={() => focusWindow(id)}
    >
      <div
        className={`flex h-9 shrink-0 items-center justify-between border-b pl-3 pr-2 ${isMaximized ? '' : 'cursor-move'} ${
          isFocused ? 'border-tide-line bg-tide-bar text-white' : 'border-black/40 bg-tide-deep text-tide-mist'
        }`}
        onMouseDown={handleTitleBarMouseDown}
        onDoubleClick={(event) => {
          if (!(event.target as HTMLElement).closest('button')) toggleMaximized();
        }}
      >
        <div className="pointer-events-none flex items-center gap-2 truncate">
          <Icon className={`h-3.5 w-3.5 shrink-0 ${isFocused ? 'text-accent' : ''}`} aria-hidden="true" />
          <span className="truncate font-mono text-xs font-bold">{windowState.title}</span>
        </div>

        <div className="flex items-center gap-1">
          <button type="button" title="Minimize" aria-label="Minimize" onClick={() => minimizeWindow(id)} className={CONTROL}>
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title={isMaximized ? 'Restore' : 'Maximize'}
            aria-label={isMaximized ? 'Restore' : 'Maximize'}
            onClick={toggleMaximized}
            className={CONTROL}
          >
            {isMaximized ? <Copy className="h-3 w-3" /> : <Square className="h-3 w-3" />}
          </button>
          <button type="button" title="Close" aria-label="Close" onClick={close} className={`${CONTROL} hover:!bg-[#b3261e]`}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">{children}</div>

      {/* Resize Handle (bottom-right) */}
      {!isMaximized && (
        <div
          onMouseDown={handleResizeMouseDown}
          className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize flex items-end justify-end p-0.5 z-20 group"
          title="Resize window"
        >
          <div className="w-1.5 h-1.5 border-r-2 border-b-2 border-tide-line group-hover:border-tide-glow" />
        </div>
      )}
    </div>
  );
};
