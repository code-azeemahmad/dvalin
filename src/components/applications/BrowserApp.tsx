import React, { useCallback, useEffect, useReducer, useState } from 'react';
import { chooseRoute, isInternal, LinkTarget, readSearchQuery, Route, toAddress } from '@/features/browser/address';
import { detectProxy, ProxyAvailability } from '@/features/browser/browserFrame';
import { browserSessionReducer, INITIAL_SESSION } from '@/features/browser/browserSession';
import { BrowserToolbar } from './browser/BrowserToolbar';
import { PageFrame } from './browser/PageFrame';
import { SearchPage } from './browser/SearchPage';
import { StartPage } from './browser/StartPage';

const describeRoute = (route: Route, year: number | null): string => {
  if (route === 'proxy') return 'Live page. Signing in does not work here.';
  if (route === 'direct') return 'Live page. If it stays blank, the site refuses to open inside another page.';
  return year === null ? 'Latest saved copy from the Internet Archive.' : `Saved copy from around ${year}, from the Internet Archive.`;
};

export const BrowserApp: React.FC = () => {
  const [session, dispatch] = useReducer(browserSessionReducer, INITIAL_SESSION);
  const [proxy, setProxy] = useState<ProxyAvailability>('checking');
  const [reloadCount, setReloadCount] = useState<number>(0);
  /** The site the user chose to open directly; other sites keep the usual route. */
  const [directHost, setDirectHost] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    void detectProxy().then((availability) => {
      if (isMounted) setProxy(availability);
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const hasProxy = proxy === 'available';
  const navigate = useCallback((target: LinkTarget) => dispatch({ type: 'visit', target }), []);
  const open = (typed: string): void => navigate({ url: toAddress(typed) });
  const setYear = (year: number | null): void => dispatch({ type: 'setYear', year });

  const entry = session.entries[session.index];
  const { url } = entry;
  const query = readSearchQuery(url);
  const isPage = !isInternal(url);
  const host = isPage ? new URL(url).hostname : null;
  const isSecurePage = window.location.protocol === 'https:';
  const route = isPage
    ? chooseRoute({ url, year: entry.year, hasProxy, preferDirect: host === directHost, isSecurePage })
    : null;
  const canOpenDirectly = entry.year === null && route !== 'direct' && !(isSecurePage && url.startsWith('http:'));

  return (
    <div className="flex h-full w-full select-none flex-col overflow-hidden bg-tide-deep font-sans text-tide-ice">
      <BrowserToolbar
        url={url}
        year={session.year}
        canGoBack={session.index > 0}
        canGoForward={session.index < session.entries.length - 1}
        onBack={() => dispatch({ type: 'step', by: -1 })}
        onForward={() => dispatch({ type: 'step', by: 1 })}
        onReload={() => setReloadCount((count) => count + 1)}
        onOpen={open}
        onYearChange={setYear}
      />

      <div className="relative min-h-0 flex-1">
        {query !== null && <SearchPage key={reloadCount} query={query} onOpen={open} />}
        {!isPage && query === null && <StartPage year={session.year} onOpen={open} onYearChange={setYear} />}
        {route && proxy !== 'checking' && (
          <PageFrame
            key={`${session.index} ${url} ${entry.year} ${route} ${reloadCount}`}
            entry={entry}
            route={route}
            hasProxy={hasProxy}
            onNavigate={navigate}
            onRetry={() => setReloadCount((count) => count + 1)}
            onOpenSavedCopy={() => setYear(new Date().getFullYear() - 1)}
          />
        )}
      </div>

      {route && (
        <div className="flex h-7 shrink-0 items-center justify-between gap-3 border-t border-tide-line bg-tide-bar pl-3 pr-6 text-[11px] text-tide-ice">
          <span className="truncate">{describeRoute(route, entry.year)}</span>
          {canOpenDirectly && (
            <button type="button" onClick={() => setDirectHost(host)} className="shrink-0 cursor-pointer font-bold underline-offset-2 hover:underline">
              Open the site directly
            </button>
          )}
          {host === directHost && route === 'direct' && (
            <button type="button" onClick={() => setDirectHost(null)} className="shrink-0 cursor-pointer font-bold underline-offset-2 hover:underline">
              Go back to the usual view
            </button>
          )}
        </div>
      )}
    </div>
  );
};
