import React, { useEffect, useRef, useState } from 'react';
import { getSandbox, readNavigation, readPageError } from '@/features/browser/browserFrame';
import { getFrameSource, LinkTarget, resolveLink, Route } from '@/features/browser/address';
import type { HistoryEntry } from '@/features/browser/browserSession';

interface PageFrameProps {
  entry: HistoryEntry;
  route: Route;
  hasProxy: boolean;
  onNavigate: (target: LinkTarget) => void;
  onRetry: () => void;
  onOpenSavedCopy: () => void;
}

const BUTTON =
  'cursor-pointer rounded-lg border-2 border-black px-3 py-1.5 font-mono text-xs font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-tide-glow';

/** A page that is still loading after this time is shown as far as it got. */
const REVEAL_AFTER_MS = 8_000;
/** The archive often needs much longer before it sends anything. */
const REVEAL_COPY_AFTER_MS = 40_000;

/** Shows one page. Mount a new one, with a new key, for every visit. */
export const PageFrame: React.FC<PageFrameProps> = ({ entry, route, hasProxy, onNavigate, onRetry, onOpenSavedCopy }) => {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const isProxied = hasProxy && route !== 'direct';
  const source = getFrameSource(entry.url, route, entry.year, hasProxy);
  const { hostname } = new URL(entry.url);

  useEffect(() => {
    const handleMessage = (event: MessageEvent): void => {
      const frame = frameRef.current?.contentWindow;
      const link = readNavigation(event, frame);
      if (link) onNavigate(resolveLink(link));
      const failure = readPageError(event, frame);
      if (failure) setError(failure);
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onNavigate]);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), route === 'archive' ? REVEAL_COPY_AFTER_MS : REVEAL_AFTER_MS);
    return () => clearTimeout(timer);
  }, [route]);

  return (
    <div className="relative h-full w-full bg-tide-deep">
      <iframe
        ref={frameRef}
        src={source}
        title={hostname}
        onLoad={() => setIsLoading(false)}
        className={`h-full w-full border-0 bg-white ${isLoading || error ? 'invisible' : ''}`}
        sandbox={getSandbox(source, isProxied, window.location.origin)}
        allow="fullscreen"
        // An isolated host page may only frame other sites without their cookies
        {...(window.crossOriginIsolated && { credentialless: '' })}
      />
      {isLoading && !error && (
        <div role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-4 font-mono text-sm text-tide-ice">
          <div className="browser-loading h-1.5 w-48 overflow-hidden rounded-full bg-tide-bar" />
          {entry.year === null ? `Opening ${hostname}` : `Looking for ${hostname} in ${entry.year}`}
        </div>
      )}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center p-8">
          <div role="alert" className="max-w-md border-2 border-black bg-white p-5 text-ink shadow-[4px_4px_0_#000]">
            <h2 className="font-mono text-base font-bold">{hostname} did not open</h2>
            <p className="mt-1.5 text-sm">{error}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={onRetry} className={`${BUTTON} bg-ink text-white`}>Try again</button>
              {route !== 'archive' && (
                <button type="button" onClick={onOpenSavedCopy} className={`${BUTTON} bg-porcelain`}>Open last year's copy</button>
              )}
              <a href={entry.url} target="_blank" rel="noopener noreferrer" className={`${BUTTON} bg-porcelain`}>Open in a new tab</a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
