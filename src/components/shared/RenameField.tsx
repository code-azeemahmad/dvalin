import React, { useRef, useState } from 'react';

interface RenameFieldProps {
  title: string;
  /** Null when the user changed their mind. */
  onDone: (title: string | null) => void;
}

/** Starts with the name selected, without its extension. Enter or a click elsewhere keeps the new name. */
export const RenameField: React.FC<RenameFieldProps> = ({ title, onDone }) => {
  const [value, setValue] = useState<string>(title);
  const isDoneRef = useRef<boolean>(false);
  // Removing the field also takes its focus away, which would answer a second time
  const finish = (result: string | null): void => {
    if (isDoneRef.current) return;
    isDoneRef.current = true;
    onDone(result);
  };
  return (
    <input
      autoFocus
      type="text"
      value={value}
      aria-label="Document name"
      onFocus={(event) => event.target.setSelectionRange(0, title.replace(/\.[^.]*$/, '').length)}
      onChange={(event) => setValue(event.target.value)}
      onBlur={() => finish(value)}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === 'Enter') finish(value);
        if (event.key === 'Escape') finish(null);
      }}
      className="h-7 w-full rounded-md border border-tide-glow bg-tide-abyss px-2 font-mono text-xs text-white outline-none select-text"
    />
  );
};
