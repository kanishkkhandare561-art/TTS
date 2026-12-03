import React from 'react';
import { Sparkles, Info } from 'lucide-react';

interface VocalBurstHelperProps {
  onInsertTag: (tag: string) => void;
  isDialogueMode?: boolean;
}

export const VocalBurstHelper: React.FC<VocalBurstHelperProps> = ({
  onInsertTag,
  isDialogueMode,
}) => {
  const vocalBursts = [
    { tag: '<laugh>', label: 'Laugh', desc: 'Adds natural laughter' },
    { tag: '<breath>', label: 'Breath', desc: 'Adds an audible inhale' },
    { tag: '<gasp>', label: 'Gasp', desc: 'Expresses sudden surprise' },
    { tag: '<sigh>', label: 'Sigh', desc: 'Conveys relief or fatigue' },
    { tag: '<chuckle>', label: 'Chuckle', desc: 'Subtle light amusement' },
  ];

  const backchannels = [
    { tag: '|yeah|', label: '|yeah|', desc: 'Agreeable acknowledgment' },
    { tag: '|mhm|', label: '|mhm|', desc: 'Affirmative hum' },
    { tag: '|right|', label: '|right|', desc: 'Attentive validation' },
    { tag: '|oh|', label: '|oh|', desc: 'Expressive reaction' },
    { tag: '|wow|', label: '|wow|', desc: 'Spontaneous awe' },
  ];

  return (
    <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 p-3.5 text-xs">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 text-slate-300 font-medium">
          <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
          <span>Gemini 3.8 Expressive Tags</span>
        </div>
        <span className="text-[11px] text-slate-500">Click to insert tag at cursor</span>
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-mono text-slate-400 mr-1">Vocal Bursts:</span>
          {vocalBursts.map((item) => (
            <button
              key={item.tag}
              type="button"
              onClick={() => onInsertTag(` ${item.tag} `)}
              className="rounded-md border border-purple-500/30 bg-purple-950/20 px-2 py-0.5 font-mono text-purple-300 transition-colors hover:border-purple-400 hover:bg-purple-900/40 hover:text-white"
              title={item.desc}
            >
              {item.label}
            </button>
          ))}
        </div>

        {isDialogueMode && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-800/40">
            <span className="text-[11px] font-mono text-slate-400 mr-1">Backchanneling:</span>
            {backchannels.map((item) => (
              <button
                key={item.tag}
                type="button"
                onClick={() => onInsertTag(` ${item.tag} `)}
                className="rounded-md border border-teal-500/30 bg-teal-950/20 px-2 py-0.5 font-mono text-teal-300 transition-colors hover:border-teal-400 hover:bg-teal-900/40 hover:text-white"
                title={item.desc}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
