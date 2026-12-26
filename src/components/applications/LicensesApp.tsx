import React from 'react';
import { ExternalLink } from 'lucide-react';
import { PLAIN_BUTTON } from '@/components/shared/styles';
import { resolveAssetPath } from '@/utils/assetPath';

export const LicensesApp: React.FC = () => (
  <div className="h-full w-full select-none space-y-4 overflow-y-auto bg-tide-deep px-6 py-5 text-sm leading-relaxed text-tide-ice">
    <p className="font-mono font-bold text-white">© 2026 The Dvalin OS contributors</p>
    <p>You may use, change and share Dvalin OS, as long as its copyright notice and license stay with it. It comes without any warranty.</p>
    <p>Dvalin OS also includes open-source work by other people. Each part keeps its own license.</p>
    <a href={resolveAssetPath('THIRD_PARTY_LICENSES.txt')} target="_blank" rel="noopener noreferrer" className={PLAIN_BUTTON}>
      Read their licenses
      <ExternalLink className="h-3 w-3" aria-hidden="true" />
    </a>
  </div>
);
