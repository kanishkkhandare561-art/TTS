import React, { useState } from 'react';
import { Check, Volume2, Loader2 } from 'lucide-react';
import { VOICES, VoiceId, VoiceProfile } from '../types';

interface VoiceSelectorProps {
  selectedVoice: VoiceId;
  onSelectVoice: (voice: VoiceId) => void;
  onPreviewSample?: (voice: VoiceProfile) => void;
  previewingVoice?: VoiceId | null;
}

export const VoiceSelector: React.FC<VoiceSelectorProps> = ({
  selectedVoice,
  onSelectVoice,
  onPreviewSample,
  previewingVoice,
}) => {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-sm font-semibold text-slate-200">
          Gemini Prebuilt Voice
        </label>
        <span className="text-xs text-slate-400">5 distinct acoustic profiles</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {VOICES.map((voice) => {
          const isSelected = selectedVoice === voice.id;
          const isPreviewing = previewingVoice === voice.id;

          return (
            <div
              key={voice.id}
              onClick={() => onSelectVoice(voice.id)}
              className={`group relative flex flex-col justify-between rounded-xl border p-3.5 text-left transition-all duration-200 cursor-pointer ${
                isSelected
                  ? 'border-indigo-500 bg-indigo-950/30 shadow-lg shadow-indigo-500/10 ring-1 ring-indigo-500'
                  : 'border-slate-800/80 bg-slate-900/50 hover:border-slate-700 hover:bg-slate-800/40'
              }`}
            >
              <div>
                {/* Top bar with avatar & gender */}
                <div className="flex items-center justify-between mb-2.5">
                  <div className="flex items-center gap-2">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-tr ${voice.avatarColor} text-xs font-bold text-white shadow-sm`}
                    >
                      {voice.name[0]}
                    </div>
                    <div>
                      <h4 className="font-semibold text-sm text-white flex items-center gap-1.5">
                        {voice.name}
                        {isSelected && (
                          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-indigo-500 text-white text-[10px]">
                            <Check className="h-2.5 w-2.5" />
                          </span>
                        )}
                      </h4>
                      <span className="text-[11px] text-slate-400">{voice.gender}</span>
                    </div>
                  </div>

                  {onPreviewSample && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPreviewSample(voice);
                      }}
                      disabled={isPreviewing}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
                      title="Preview sample"
                    >
                      {isPreviewing ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-400" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                </div>

                {/* Character & Tags */}
                <p className="text-xs text-slate-300 leading-snug line-clamp-2">
                  {voice.character}
                </p>

                <div className="mt-2.5 flex flex-wrap gap-1">
                  {voice.tags.slice(0, 2).map((tag) => (
                    <span
                      key={tag}
                      className="rounded bg-slate-800/80 px-1.5 py-0.5 text-[10px] text-slate-400"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              {/* Best for bottom hint */}
              <div className="mt-3 pt-2 border-t border-slate-800/60 text-[11px] text-slate-500 line-clamp-1">
                {voice.bestFor.split(',')[0]}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
