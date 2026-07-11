/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { Sparkles, Paperclip, Terminal, Zap, Play } from 'lucide-react';
import { PRESET_PROMPTS } from '../data/demoData';

interface PromptComposerProps {
  onGenerate: (prompt: string, presetId?: string) => void;
  isGenerating: boolean;
  onPlayDemo?: () => void;
}

export function PromptComposer({ onGenerate, isGenerating, onPlayDemo }: PromptComposerProps) {
  const [promptText, setPromptText] = useState<string>(
    "Create a compact robot repairer who lives in a flooded city. He wears an old yellow raincoat, has a homemade mechanical right arm, and moves with awkward confidence."
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptText.trim() || isGenerating) return;
    onGenerate(promptText);
  };

  const handleSelectPreset = (preset: typeof PRESET_PROMPTS[number]) => {
    if (isGenerating) return;
    setPromptText(preset.prompt);
    onGenerate(preset.prompt, preset.id);
  };

  return (
    <div className="w-full bg-[#0C0C0C]/80 backdrop-blur-xl border-t border-white/5 p-4 flex flex-col gap-3">
      {/* Label and future attachment option */}
      <div className="flex items-center justify-between text-xs">
        <span className="font-mono text-neutral-500 uppercase tracking-widest flex items-center gap-1.5 font-bold text-[10px]">
          <Terminal className="w-3.5 h-3.5 text-blue-400" />
          Prompt Composer
        </span>
        <div className="flex items-center gap-3">
          {onPlayDemo && (
            <button
              type="button"
              onClick={onPlayDemo}
              disabled={isGenerating}
              className="text-blue-400 hover:text-blue-300 transition-all flex items-center gap-1 text-[10px] font-mono hover:underline disabled:opacity-50 uppercase tracking-wider font-semibold border border-blue-500/20 bg-blue-500/5 px-2 py-0.5 rounded animate-pulse cursor-pointer"
              title="Run a scripted multi-agent sequence to showcase active calibration"
            >
              <Play className="w-2.5 h-2.5 fill-current" />
              Play Demo Autopilot
            </button>
          )}
          <button
            type="button"
            className="text-neutral-500 hover:text-white transition-all flex items-center gap-1 text-[10px] font-mono hover:underline disabled:opacity-50 uppercase tracking-wider cursor-pointer"
            title="Upload character image/moodboard reference as guidance (future capability)"
            disabled={isGenerating}
          >
            <Paperclip className="w-3.5 h-3.5" />
            Attach Asset
          </button>
        </div>
      </div>

      {/* Main Composer Form */}
      <form onSubmit={handleSubmit} className="relative flex gap-4 items-end">
        <div className="flex-1">
          <textarea
            rows={3}
            value={promptText}
            onChange={(e) => setPromptText(e.target.value)}
            disabled={isGenerating}
            placeholder="Describe your character in rich descriptive language (colors, parts, silhouette, mood, motion, apparel)..."
            className="w-full bg-neutral-900 border border-white/10 rounded-lg p-3 text-xs leading-relaxed text-neutral-300 h-20 resize-none outline-none focus:border-blue-500/50 disabled:opacity-50 placeholder:text-neutral-600 font-mono"
          />
        </div>

        {/* Generate Button on the right side matching layout */}
        <div className="shrink-0 h-20 flex items-center">
          <button
            type="submit"
            disabled={isGenerating || !promptText.trim()}
            className="px-6 h-12 bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold rounded-lg transition-colors shadow-lg shadow-blue-900/20 disabled:bg-[#1a1c1e] disabled:text-neutral-600 disabled:shadow-none cursor-pointer disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isGenerating ? (
              <>
                <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                FORGING...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 fill-current" />
                GENERATE
              </>
            )}
          </button>
        </div>
      </form>

      {/* Preset Chips */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2 border-t border-white/5 pt-2">
        <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-widest sm:mr-1">
          Preset Synapses:
        </span>
        <div className="flex flex-wrap gap-1.5">
          {PRESET_PROMPTS.map((preset) => {
            const isSelected = promptText === preset.prompt;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset)}
                disabled={isGenerating}
                className={`px-2.5 py-1 rounded-md border text-[10px] font-mono transition-all flex items-center gap-1 cursor-pointer disabled:opacity-50 ${
                  isSelected
                    ? 'bg-blue-500/10 text-blue-400 border-blue-500/20 font-semibold'
                    : 'bg-neutral-900 border-white/5 text-neutral-400 hover:text-white hover:border-white/10'
                }`}
              >
                <Zap className={`w-2.5 h-2.5 fill-current ${isSelected ? 'text-blue-400' : 'text-neutral-500'}`} />
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
