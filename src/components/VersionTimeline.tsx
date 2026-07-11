/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { History } from 'lucide-react';
import { CharacterVersion } from '../types';

interface VersionTimelineProps {
  versions: CharacterVersion[];
  currentVersionId: string;
  onSelectVersion: (version: CharacterVersion) => void;
}

export function VersionTimeline({
  versions,
  currentVersionId,
  onSelectVersion
}: VersionTimelineProps) {
  return (
    <div className="w-full flex items-center justify-between gap-6 overflow-hidden">
      {/* Label and Info */}
      <div className="flex items-center gap-2 min-w-[140px] shrink-0">
        <History className="w-3.5 h-3.5 text-blue-400" />
        <span className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest">TIMELINE</span>
        <span className="text-[9px] bg-neutral-900 border border-white/5 text-neutral-400 px-1.5 py-0.5 rounded-full font-mono">{versions.length} CP</span>
      </div>

      {/* Horizontal Scroll Timeline */}
      <div className="flex-grow overflow-x-auto py-1 custom-scrollbar select-none scrollbar-none">
        <div className="flex items-center gap-2 flex-nowrap">
          {versions.map((ver, idx) => {
            const isActive = ver.id === currentVersionId;
            return (
              <button
                key={ver.id}
                onClick={() => onSelectVersion(ver)}
                className={`px-3 py-1.5 rounded border text-left transition-all cursor-pointer flex items-center gap-2 text-[10px] font-mono shrink-0 ${
                  isActive
                    ? 'bg-blue-500/10 border-blue-500/30 text-blue-400 font-semibold'
                    : 'bg-neutral-900 border-white/5 text-neutral-400 hover:text-white hover:border-white/10'
                }`}
                title={`Restore ${ver.name} version`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-blue-400 animate-pulse' : 'bg-neutral-600'}`}></span>
                <span className={isActive ? 'text-blue-400' : 'text-neutral-400'}>{ver.version}</span>
                <span className="text-neutral-500 max-w-[100px] truncate">{ver.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
