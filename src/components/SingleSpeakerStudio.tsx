import React, { useState, useRef } from 'react';
import {
  Sparkles,
  Wand2,
  Mic,
  Loader2,
  Volume2,
  Sliders,
  FileText,
  AlertCircle,
  Lightbulb,
} from 'lucide-react';
import {
  VoiceId,
  STYLE_PRESETS,
  SAMPLE_SCRIPTS,
  GeneratedAudioItem,
} from '../types';
import { VoiceSelector } from './VoiceSelector';
import { VocalBurstHelper } from './VocalBurstHelper';
import { apiFetch } from '../lib/api';

interface SingleSpeakerStudioProps {
  onAudioGenerated: (item: GeneratedAudioItem) => void;
  selectedVoice: VoiceId;
  setSelectedVoice: (voice: VoiceId) => void;
}

export const SingleSpeakerStudio: React.FC<SingleSpeakerStudioProps> = ({
  onAudioGenerated,
  selectedVoice,
  setSelectedVoice,
}) => {
  const [text, setText] = useState<string>(
    'Welcome to AuraTTS. Powered by Gemini 3.8, I can narrate your stories, articles, and presentations with natural pacing and authentic emotional nuance. <breath> What would you like to hear today?'
  );
  const [style, setStyle] = useState<string>('Warm, engaging and conversational');
  const [model, setModel] = useState<'gemini-3.8-flash-lite-tts' | 'gemini-3.8-flash-tts'>('gemini-3.8-flash-lite-tts');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isPolishing, setIsPolishing] = useState<boolean>(false);
  const [isGeneratingIdea, setIsGeneratingIdea] = useState<boolean>(false);
  const [previewingVoice, setPreviewingVoice] = useState<VoiceId | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Word count and estimated time
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const estimatedSeconds = Math.ceil((wordCount / 140) * 60);

  const handleInsertTag = (tag: string) => {
    if (!textareaRef.current) return;
    const start = textareaRef.current.selectionStart;
    const end = textareaRef.current.selectionEnd;
    const newText = text.substring(0, start) + tag + text.substring(end);
    setText(newText);
    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(start + tag.length, start + tag.length);
      }
    }, 50);
  };

  const handleGenerateTTS = async () => {
    if (!text.trim()) {
      setErrorMessage('Please enter text to generate speech.');
      return;
    }

    setErrorMessage(null);
    setIsGenerating(true);

    try {
      const response = await apiFetch('/api/tts/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: text.trim(),
          voice: selectedVoice,
          model,
          style: style.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Speech generation failed');
      }

      const newItem: GeneratedAudioItem = {
        id: `single-${Date.now()}`,
        title: `${selectedVoice} Narration`,
        text: text.trim(),
        audioBase64: data.audioBase64,
        mimeType: data.mimeType || 'audio/wav',
        voice: data.voice || selectedVoice,
        model: data.model || model,
        style: style.trim() || undefined,
        timestamp: Date.now(),
        isDialogue: false,
      };

      onAudioGenerated(newItem);
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'An error occurred while generating audio. Please check your network and API key.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePreviewVoice = async (voiceProfile: any) => {
    setPreviewingVoice(voiceProfile.id);
    setErrorMessage(null);

    try {
      const response = await apiFetch('/api/tts/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: voiceProfile.sampleQuote,
          voice: voiceProfile.id,
          model: 'gemini-3.8-flash-lite-tts',
          style: 'Natural and signature preview',
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to preview voice');
      }

      const audio = new Audio(`data:audio/wav;base64,${data.audioBase64}`);
      audio.play().catch(console.error);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to play voice preview');
    } finally {
      setPreviewingVoice(null);
    }
  };

  const handlePolishText = async () => {
    if (!text.trim()) return;
    setIsPolishing(true);
    setErrorMessage(null);
    try {
      const response = await apiFetch('/api/script/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'enhance',
          text,
        }),
      });
      const data = await response.json();
      if (data.result) {
        setText(data.result);
      }
    } catch (err: any) {
      setErrorMessage('Could not polish script: ' + err.message);
    } finally {
      setIsPolishing(false);
    }
  };

  const handleGenerateScriptIdea = async () => {
    setIsGeneratingIdea(true);
    setErrorMessage(null);
    try {
      const ideas = [
        'A calming description of an aurora borealis night sky over Iceland',
        'A dynamic product announcement for an acoustic soundscape app',
        'A thought-provoking micro-essay on how sound influences human memory',
        'A warm culinary introduction to traditional baking in Paris',
      ];
      const randomTopic = ideas[Math.floor(Math.random() * ideas.length)];

      const response = await apiFetch('/api/script/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate',
          prompt: randomTopic,
          mode: 'single',
        }),
      });
      const data = await response.json();
      if (data.result) {
        setText(data.result);
      }
    } catch (err: any) {
      setErrorMessage('Could not generate script: ' + err.message);
    } finally {
      setIsGeneratingIdea(false);
    }
  };

  const loadSample = (sample: typeof SAMPLE_SCRIPTS[number]) => {
    setText(sample.text);
    setSelectedVoice(sample.voice);
    setStyle(sample.style);
  };

  return (
    <div className="space-y-6">
      {/* Voice Selection Cards */}
      <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-5 backdrop-blur-md">
        <VoiceSelector
          selectedVoice={selectedVoice}
          onSelectVoice={setSelectedVoice}
          onPreviewSample={handlePreviewVoice}
          previewingVoice={previewingVoice}
        />
      </div>

      {/* Script & Voice Direction Workspace */}
      <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-5 backdrop-blur-md space-y-4">
        {/* Sample scripts quick bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/60 pb-3">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-indigo-400" />
            <span className="text-xs font-semibold text-slate-300">Quick Starters:</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_SCRIPTS.map((s) => (
              <button
                key={s.title}
                type="button"
                onClick={() => loadSample(s)}
                className="rounded-lg border border-slate-700/60 bg-slate-800/60 px-2.5 py-1 text-xs text-slate-300 hover:border-indigo-500/50 hover:bg-slate-800 hover:text-white transition-all"
              >
                {s.title} ({s.voice})
              </button>
            ))}
          </div>
        </div>

        {/* Text Input Area */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-semibold text-slate-200">
              Script Text
            </label>
            <div className="flex items-center gap-3 text-xs text-slate-400">
              <span>{wordCount} words</span>
              <span>•</span>
              <span>{text.length} chars</span>
              <span>•</span>
              <span className="font-mono text-indigo-400">~{estimatedSeconds}s audio</span>
            </div>
          </div>

          <div className="relative">
            <textarea
              ref={textareaRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={5}
              placeholder="Enter text to speak, or use sample templates..."
              className="w-full resize-y rounded-xl border border-slate-800 bg-slate-950/70 p-4 font-normal text-slate-100 placeholder-slate-500 transition-all focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/50 leading-relaxed"
            />
          </div>

          {/* Vocal Burst Helpers */}
          <VocalBurstHelper onInsertTag={handleInsertTag} isDialogueMode={false} />

          {/* AI Assistance Buttons */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={handlePolishText}
              disabled={isPolishing || !text.trim()}
              className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-800/40 px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-slate-700 hover:bg-slate-800 hover:text-white disabled:opacity-50"
            >
              {isPolishing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-400" />
              ) : (
                <Wand2 className="h-3.5 w-3.5 text-indigo-400" />
              )}
              <span>Polish for Speech (Cadence & Pauses)</span>
            </button>

            <button
              type="button"
              onClick={handleGenerateScriptIdea}
              disabled={isGeneratingIdea}
              className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-800/40 px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-slate-700 hover:bg-slate-800 hover:text-white disabled:opacity-50"
            >
              {isGeneratingIdea ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-400" />
              ) : (
                <Lightbulb className="h-3.5 w-3.5 text-amber-400" />
              )}
              <span>Generate Fresh Topic Script</span>
            </button>
          </div>
        </div>

        {/* Voice Direction & Style Prompting */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-800/60">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Sliders className="h-3.5 w-3.5 text-indigo-400" />
                <span>Speech Style & Emotion Direction</span>
              </label>
            </div>

            <input
              type="text"
              value={style}
              onChange={(e) => setStyle(e.target.value)}
              placeholder="e.g. Warm, empathetic documentary narrator with gentle cadence"
              className="w-full rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5 text-xs text-slate-100 placeholder-slate-500 transition-all focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />

            {/* Quick style pills */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {STYLE_PRESETS.slice(0, 4).map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setStyle(p.value)}
                  className="rounded-md bg-slate-800/60 px-2 py-0.5 text-[11px] text-slate-400 hover:bg-slate-700 hover:text-slate-200 transition-colors"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300">
              TTS Engine Model
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setModel('gemini-3.8-flash-lite-tts')}
                className={`rounded-xl border p-2.5 text-left transition-all ${
                  model === 'gemini-3.8-flash-lite-tts'
                    ? 'border-indigo-500 bg-indigo-950/30 ring-1 ring-indigo-500 text-white'
                    : 'border-slate-800 bg-slate-950/50 text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                }`}
              >
                <div className="font-semibold text-xs text-slate-100 flex items-center justify-between">
                  <span>3.8 Flash-Lite</span>
                  <span className="text-[10px] rounded bg-indigo-500/20 text-indigo-300 px-1">Fast</span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400 leading-snug">
                  High-efficiency, low-latency, ideal for narrations & reading.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setModel('gemini-3.8-flash-tts')}
                className={`rounded-xl border p-2.5 text-left transition-all ${
                  model === 'gemini-3.8-flash-tts'
                    ? 'border-indigo-500 bg-indigo-950/30 ring-1 ring-indigo-500 text-white'
                    : 'border-slate-800 bg-slate-950/50 text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                }`}
              >
                <div className="font-semibold text-xs text-slate-100 flex items-center justify-between">
                  <span>3.8 Flash TTS</span>
                  <span className="text-[10px] rounded bg-purple-500/20 text-purple-300 px-1">Studio</span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400 leading-snug">
                  Flagship audio model. Nuanced emotional delivery & vocal bursts.
                </p>
              </button>
            </div>
          </div>
        </div>

        {/* Error notice */}
        {errorMessage && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-950/20 p-3 text-xs text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Action Button */}
        <div className="pt-2">
          <button
            type="button"
            onClick={handleGenerateTTS}
            disabled={isGenerating || !text.trim()}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition-all hover:shadow-indigo-500/40 hover:brightness-110 active:scale-[0.99] disabled:opacity-50 disabled:pointer-events-none"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>Generating Speech with Gemini 3.8...</span>
              </>
            ) : (
              <>
                <Mic className="h-5 w-5" />
                <span>Generate Voice Speech ({selectedVoice})</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
