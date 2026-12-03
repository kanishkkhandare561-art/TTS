import React from 'react';
import {
  Play,
  Download,
  Trash2,
  Clock,
  Sparkles,
  Volume2,
  Users,
} from 'lucide-react';
import { GeneratedAudioItem } from '../types';

interface GenerationHistoryProps {
  items: GeneratedAudioItem[];
  activeItemId?: string;
  onSelectItem: (item: GeneratedAudioItem) => void;
  onDeleteItem: (id: string) => void;
  onClearHistory: () => void;
}

export const GenerationHistory: React.FC<GenerationHistoryProps> = ({
  items,
  activeItemId,
  onSelectItem,
  onDeleteItem,
  onClearHistory,
}) => {
  const downloadItem = (item: GeneratedAudioItem, e: React.MouseEvent) => {
    e.stopPropagation();
    const byteCharacters = atob(item.audioBase64);
    const byteArrays = [];
    for (let offset = 0; offset < byteCharacters.length; offset += 512) {
      const slice = byteCharacters.slice(offset, offset + 512);
      const byteNumbers = new Array(slice.length);
      for (let i = 0; i < slice.length; i++) {
        byteNumbers[i] = slice.charCodeAt(i);
      }
      byteArrays.push(new Uint8Array(byteNumbers));
    }
    const blob = new Blob(byteArrays, { type: item.mimeType || 'audio/wav' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `auratts_${item.voice.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${item.timestamp}.wav`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const formatTimestamp = (ts: number) => {
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-800/80 bg-slate-900/40 p-6 text-center text-slate-400">
        <Clock className="mx-auto h-7 w-7 text-slate-600 mb-2" />
        <p className="text-sm font-medium text-slate-300">No Generations Yet</p>
        <p className="mt-1 text-xs text-slate-500">
          Generated audio clips will be saved in your session library here.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-5 backdrop-blur-md space-y-4">
      <div className="flex items-center justify-between border-b border-slate-800/60 pb-3">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-indigo-400" />
          <h4 className="font-semibold text-sm text-slate-200">Session Audio Library</h4>
          <span className="text-xs text-slate-500 font-mono">({items.length})</span>
        </div>
        <button
          onClick={onClearHistory}
          className="text-xs text-slate-400 hover:text-rose-400 transition-colors"
        >
          Clear All
        </button>
      </div>

      <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
        {items.map((item) => {
          const isActive = item.id === activeItemId;

          return (
            <div
              key={item.id}
              onClick={() => onSelectItem(item)}
              className={`group flex items-center justify-between rounded-xl border p-3 cursor-pointer transition-all ${
                isActive
                  ? 'border-indigo-500/80 bg-indigo-950/30 ring-1 ring-indigo-500/50'
                  : 'border-slate-800 bg-slate-950/40 hover:border-slate-700 hover:bg-slate-900/50'
              }`}
            >
              <div className="flex items-center gap-3 overflow-hidden pr-2">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white font-bold text-xs ${
                    item.isDialogue
                      ? 'bg-gradient-to-tr from-teal-500 to-indigo-600'
                      : 'bg-gradient-to-tr from-indigo-500 to-purple-600'
                  }`}
                >
                  {item.isDialogue ? <Users className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </div>

                <div className="overflow-hidden">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-white truncate max-w-[180px]">
                      {item.title}
                    </span>
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-mono text-slate-300">
                      {item.voice}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 truncate max-w-sm mt-0.5">
                    {item.text.replace(/\n+/g, ' ')}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[10px] font-mono text-slate-500">
                  {formatTimestamp(item.timestamp)}
                </span>

                <button
                  onClick={(e) => downloadItem(item, e)}
                  className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
                  title="Download WAV"
                >
                  <Download className="h-3.5 w-3.5" />
                </button>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteItem(item.id);
                  }}
                  className="rounded p-1.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400 transition-colors"
                  title="Delete"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
