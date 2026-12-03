import React, { useState, useEffect } from 'react';
import {
  Mic,
  Users,
  Clock,
  Sparkles,
  Radio,
  Sliders,
  Volume2,
  Info,
  Waves,
} from 'lucide-react';
import { VoiceId, GeneratedAudioItem } from './types';
import { SingleSpeakerStudio } from './components/SingleSpeakerStudio';
import { DialogueStudio } from './components/DialogueStudio';
import { AudioPlayer } from './components/AudioPlayer';
import { GenerationHistory } from './components/GenerationHistory';
import { ApiKeyButton } from './components/ApiKeyButton';

const LOCAL_STORAGE_KEY = 'auratts_history_v1';

export default function App() {
  const [activeTab, setActiveTab] = useState<'single' | 'dialogue' | 'history'>('single');
  const [selectedVoice, setSelectedVoice] = useState<VoiceId>('Kore');
  const [currentAudioItem, setCurrentAudioItem] = useState<GeneratedAudioItem | null>(null);
  const [history, setHistory] = useState<GeneratedAudioItem[]>([]);

  // Load history from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setHistory(parsed);
          if (parsed.length > 0 && !currentAudioItem) {
            setCurrentAudioItem(parsed[0]);
          }
        }
      }
    } catch {
      // ignore
    }
  }, []);

  // Save history to localStorage
  const saveHistory = (items: GeneratedAudioItem[]) => {
    setHistory(items);
    try {
      // Keep up to 20 items to stay within storage limits
      const trimmed = items.slice(0, 20);
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // storage quota fallback
    }
  };

  const handleAudioGenerated = (item: GeneratedAudioItem) => {
    setCurrentAudioItem(item);
    const updated = [item, ...history.filter((h) => h.id !== item.id)];
    saveHistory(updated);
  };

  const handleDeleteHistoryItem = (id: string) => {
    const updated = history.filter((h) => h.id !== id);
    saveHistory(updated);
    if (currentAudioItem?.id === id) {
      setCurrentAudioItem(updated[0] || null);
    }
  };

  const handleClearHistory = () => {
    saveHistory([]);
    setCurrentAudioItem(null);
  };

  return (
    <div className="min-h-screen bg-[#0b0f17] text-slate-100 flex flex-col selection:bg-indigo-500/30 selection:text-indigo-200">
      {/* Top Studio Bar */}
      <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-[#0b0f17]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-cyan-400 text-white shadow-lg shadow-indigo-500/25 ring-1 ring-white/20">
              <Waves className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold tracking-tight text-white text-base">AuraTTS</span>
                <span className="rounded-full bg-gradient-to-r from-indigo-500/20 to-purple-500/20 px-2 py-0.5 text-[10px] font-semibold text-indigo-300 ring-1 ring-indigo-500/30">
                  Gemini 3.8
                </span>
              </div>
              <p className="text-[11px] text-slate-400">Next-Gen Acoustic Voice Synthesis Studio</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
          <ApiKeyButton />
          {/* Navigation Mode Switcher */}
          <div className="flex items-center rounded-xl border border-slate-800 bg-slate-900/80 p-1 shadow-inner">
            <button
              onClick={() => setActiveTab('single')}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                activeTab === 'single'
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Mic className="h-3.5 w-3.5" />
              <span>Single Voice</span>
            </button>

            <button
              onClick={() => setActiveTab('dialogue')}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                activeTab === 'dialogue'
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>Screenplay Dialogue</span>
            </button>

            <button
              onClick={() => setActiveTab('history')}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                activeTab === 'history'
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>Library ({history.length})</span>
            </button>
          </div>
          </div>
        </div>
      </header>

      {/* Main Studio Workspace */}
      <main className="mx-auto flex-1 w-full max-w-7xl px-4 py-6 sm:px-6 space-y-6">
        {/* Master Audio Monitor */}
        <AudioPlayer item={currentAudioItem} />

        {/* Tab content view */}
        <div className="transition-all">
          {activeTab === 'single' && (
            <SingleSpeakerStudio
              onAudioGenerated={handleAudioGenerated}
              selectedVoice={selectedVoice}
              setSelectedVoice={setSelectedVoice}
            />
          )}

          {activeTab === 'dialogue' && (
            <DialogueStudio onAudioGenerated={handleAudioGenerated} />
          )}

          {activeTab === 'history' && (
            <GenerationHistory
              items={history}
              activeItemId={currentAudioItem?.id}
              onSelectItem={(item) => setCurrentAudioItem(item)}
              onDeleteItem={handleDeleteHistoryItem}
              onClearHistory={handleClearHistory}
            />
          )}
        </div>

        {/* Features / Capabilities Banner */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-slate-800/60">
          <div className="rounded-xl border border-slate-800/80 bg-slate-900/30 p-4">
            <div className="flex items-center gap-2 mb-1.5 text-indigo-400 font-semibold text-xs">
              <Radio className="h-4 w-4" />
              <span>Acoustic Fidelity</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Native 24kHz mono 16-bit uncompressed WAV delivery with natural breathing pauses and realistic acoustic resonance.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800/80 bg-slate-900/30 p-4">
            <div className="flex items-center gap-2 mb-1.5 text-purple-400 font-semibold text-xs">
              <Sparkles className="h-4 w-4" />
              <span>Expressive Vocal Bursts</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Supports inline vocal cues like <code className="text-purple-300 font-mono">&lt;laugh&gt;</code>, <code className="text-purple-300 font-mono">&lt;breath&gt;</code>, and backchanneling cues <code className="text-teal-300 font-mono">|yeah|</code>.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800/80 bg-slate-900/30 p-4">
            <div className="flex items-center gap-2 mb-1.5 text-teal-400 font-semibold text-xs">
              <Users className="h-4 w-4" />
              <span>Dual-Speaker Staging</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Create complete podcasts, audio dramas, and conversational interviews using Gemini 3.8 multi-speaker audio synthesis.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/60 py-4 text-center text-xs text-slate-500">
        <p>AuraTTS Studio • Powered by Google Gemini 3.8 Flash Lite TTS & Flash TTS</p>
      </footer>
    </div>
  );
}
