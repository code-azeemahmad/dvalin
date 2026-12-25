import React from 'react';
import { AArrowDown, AArrowUp, Check, Copy, Download, Moon, PanelLeft, Search, Sun, WrapText } from 'lucide-react';
import { EditorPreferences, FONT_SIZES } from '@/features/editor/editorPreferences';

interface EditorToolbarProps {
  title: string;
  preferences: EditorPreferences;
  hasCopied: boolean;
  onChange: (change: Partial<EditorPreferences>) => void;
  onFind: () => void;
  onCopy: () => void;
  onDownload: () => void;
}

interface ToolProps {
  label: string;
  isPressed?: boolean;
  isDisabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}

const Tool: React.FC<ToolProps> = ({ label, isPressed, isDisabled, onClick, children }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    aria-pressed={isPressed}
    disabled={isDisabled}
    onClick={onClick}
    className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-white hover:bg-white/15 disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent focus-visible:outline focus-visible:outline-2 focus-visible:outline-tide-glow [&>svg]:h-4 [&>svg]:w-4 ${isPressed ? 'bg-white/20' : ''}`}
  >
    {children}
  </button>
);

export const EditorToolbar: React.FC<EditorToolbarProps> = ({ title, preferences, hasCopied, onChange, onFind, onCopy, onDownload }) => {
  const { isListOpen, isWrapped, isPaper, fontSize } = preferences;
  const sizeIndex = FONT_SIZES.findIndex((size) => size === fontSize);
  return (
    <div role="toolbar" aria-label="Editor tools" className="flex h-11 shrink-0 items-center gap-0.5 border-b border-tide-line bg-tide-bar px-2.5">
      <Tool label="Show documents" isPressed={isListOpen} onClick={() => onChange({ isListOpen: !isListOpen })}><PanelLeft /></Tool>
      <h1 className="mx-2 min-w-0 flex-1 truncate font-mono text-xs font-bold text-white">{title}</h1>
      <Tool label="Find and replace (Ctrl+F)" onClick={onFind}><Search /></Tool>
      <Tool label="Wrap long lines" isPressed={isWrapped} onClick={() => onChange({ isWrapped: !isWrapped })}><WrapText /></Tool>
      <Tool label="Smaller text" isDisabled={sizeIndex === 0} onClick={() => onChange({ fontSize: FONT_SIZES[sizeIndex - 1] })}><AArrowDown /></Tool>
      <Tool label="Larger text" isDisabled={sizeIndex === FONT_SIZES.length - 1} onClick={() => onChange({ fontSize: FONT_SIZES[sizeIndex + 1] })}><AArrowUp /></Tool>
      <Tool label={isPaper ? 'Switch to night' : 'Switch to paper'} onClick={() => onChange({ isPaper: !isPaper })}>{isPaper ? <Moon /> : <Sun />}</Tool>
      <span className="mx-1 h-4 w-px bg-tide-line" aria-hidden="true" />
      <Tool label={hasCopied ? 'Copied' : 'Copy all text'} onClick={onCopy}>{hasCopied ? <Check /> : <Copy />}</Tool>
      <Tool label="Download to your computer" onClick={onDownload}><Download /></Tool>
    </div>
  );
};
