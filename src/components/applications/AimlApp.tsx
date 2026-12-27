import React, { useState } from 'react';
import { getName } from '@/features/aiml/runes';
import { useMind } from '@/features/aiml/useMind';
import { FOCUS_RING } from '@/components/shared/styles';
import { DreamPage } from './aiml/DreamPage';
import { FoolPage } from './aiml/FoolPage';
import { TeachPage } from './aiml/TeachPage';
import { TestPage } from './aiml/TestPage';

type PageId = 'teach' | 'test' | 'dream' | 'fool';

interface Page {
  id: PageId;
  title: string;
  /** All four are one idea: walk down the slope of the error, and choose what may move. */
  formula: string;
  idea: string;
  term: string;
}

const PAGES: readonly Page[] = [
  { id: 'teach', title: 'Teach', formula: 'w ← w − η ∂E/∂w', idea: 'The ink stays. The mind changes.', term: 'Gradient descent' },
  { id: 'test', title: 'Test', formula: 'p = softmax(V tanh(W x))', idea: 'Nothing changes. It only answers.', term: 'Forward pass' },
  { id: 'dream', title: 'Dream', formula: 'x ← x − η ∂E/∂x', idea: 'The mind stays. The ink changes.', term: 'Activation maximization' },
  { id: 'fool', title: 'Fool', formula: 'x ← x − η sign(∂E/∂x), |Δx| ≤ ε', idea: 'The mind stays. The ink changes only a little.', term: 'Adversarial example' },
];

/** AIML: teach a small neural network three runes, then run it backwards. Everything is computed here, live. */
export const AimlApp: React.FC = () => {
  const mind = useMind();
  const [pageId, setPageId] = useState<PageId>('teach');
  const page = PAGES.find(({ id }) => id === pageId) ?? PAGES[0];
  const names = mind.runes.map(getName);
  return (
    <div className="flex h-full w-full flex-col bg-tide-deep font-mono text-tide-ice">
      <nav aria-label="AIML" className="flex shrink-0 gap-1 border-b border-tide-line bg-tide-bar px-3 pt-2">
        {PAGES.map(({ id, title }, i) => (
          <button
            key={id}
            type="button"
            aria-current={id === pageId ? 'page' : undefined}
            disabled={mind.isLearning && id !== pageId}
            onClick={() => setPageId(id)}
            className={`cursor-pointer rounded-t-lg px-3 py-2 text-xs font-bold disabled:cursor-default disabled:opacity-45 ${FOCUS_RING} ${id === pageId ? 'bg-tide-deep text-white' : 'text-tide-mist enabled:hover:text-white'}`}
          >
            {i + 1} {title}
          </button>
        ))}
      </nav>
      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        {pageId === 'teach' && <TeachPage mind={mind} />}
        {pageId === 'test' && <TestPage mind={mind} names={names} />}
        {pageId === 'dream' && <DreamPage mind={mind} names={names} />}
        {pageId === 'fool' && <FoolPage mind={mind} names={names} />}
      </div>
      <footer className="flex shrink-0 flex-wrap items-baseline gap-x-4 gap-y-1 border-t border-tide-line bg-tide-abyss px-5 py-2 text-[11px]">
        <span className="font-bold text-white">{page.formula}</span>
        <span>{page.idea}</span>
        <span className="ml-auto text-tide-mist">{page.term}</span>
      </footer>
    </div>
  );
};
