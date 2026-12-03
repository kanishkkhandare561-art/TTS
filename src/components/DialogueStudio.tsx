import React, { useState } from 'react';
import {
  Users,
  Plus,
  Trash2,
  Sparkles,
  Loader2,
  Mic,
  MessageSquare,
  Wand2,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';
import {
  VoiceId,
  VOICES,
  DialogueTurn,
  SpeakerConfig,
  GeneratedAudioItem,
} from '../types';
import { VocalBurstHelper } from './VocalBurstHelper';
import { apiFetch } from '../lib/api';

interface DialogueStudioProps {
  onAudioGenerated: (item: GeneratedAudioItem) => void;
}

const DEFAULT_DIALOGUE_PRESETS = [
  {
    title: 'AI Technology Podcast',
    s1: { name: 'Alex', voice: 'Puck' as VoiceId, style: 'Enthusiastic, energetic podcast host' },
    s2: { name: 'Sam', voice: 'Kore' as VoiceId, style: 'Calm, thoughtful, articulate AI researcher' },
    turns: [
      {
        id: '1',
        speaker: 'Alex',
        text: 'Welcome back everyone! <breath> Today we are witnessing a massive leap in generative speech.',
        style: 'High energy, welcoming',
      },
      {
        id: '2',
        speaker: 'Sam',
        text: "That's right, |yeah| the models can now understand subtle timing, laughter, and multi-speaker screenplays effortlessly.",
        style: 'Reflective, amazed',
      },
      {
        id: '3',
        speaker: 'Alex',
        text: 'Wait, <laugh> did you hear that breath? It sounds completely natural!',
        style: 'Excited and playful',
      },
      {
        id: '4',
        speaker: 'Sam',
        text: 'Exactly. |mhm| The line between synthesized audio and real studio recording is practically invisible now.',
        style: 'Insightful, appreciative',
      },
    ],
  },
  {
    title: 'Space Mission Briefing',
    s1: { name: 'Commander', voice: 'Fenrir' as VoiceId, style: 'Firm, focused military flight officer' },
    s2: { name: 'Astra', voice: 'Zephyr' as VoiceId, style: 'Serene, precise spacecraft onboard intelligence' },
    turns: [
      {
        id: '1',
        speaker: 'Commander',
        text: 'Astra, report telemetry status for the orbital deceleration burn.',
        style: 'Authoritative, calm command',
      },
      {
        id: '2',
        speaker: 'Astra',
        text: 'All thrusters are aligned at optimal attitude. |yeah| Atmospheric entry corridor will open in forty-five seconds.',
        style: 'Gentle, reassuring AI interface',
      },
      {
        id: '3',
        speaker: 'Commander',
        text: 'Understood. Lock in vector calculation. Hold steady everyone.',
        style: 'Composed, disciplined',
      },
    ],
  },
];

export const DialogueStudio: React.FC<DialogueStudioProps> = ({ onAudioGenerated }) => {
  const [speaker1, setSpeaker1] = useState<SpeakerConfig>({
    name: 'Alex',
    voice: 'Puck',
    style: 'Enthusiastic podcast host',
  });

  const [speaker2, setSpeaker2] = useState<SpeakerConfig>({
    name: 'Sam',
    voice: 'Kore',
    style: 'Articulate, thoughtful co-host',
  });

  const [turns, setTurns] = useState<DialogueTurn[]>(DEFAULT_DIALOGUE_PRESETS[0].turns);
  const [activeTurnId, setActiveTurnId] = useState<string>('1');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isGeneratingIdea, setIsGeneratingIdea] = useState<boolean>(false);
  const [topicInput, setTopicInput] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const addTurn = (speakerName: string) => {
    const newTurn: DialogueTurn = {
      id: Date.now().toString(),
      speaker: speakerName,
      text: '',
      style: speakerName === speaker1.name ? speaker1.style : speaker2.style,
    };
    setTurns([...turns, newTurn]);
    setActiveTurnId(newTurn.id);
  };

  const removeTurn = (id: string) => {
    if (turns.length <= 1) return;
    setTurns(turns.filter((t) => t.id !== id));
  };

  const updateTurnText = (id: string, text: string) => {
    setTurns(turns.map((t) => (t.id === id ? { ...t, text } : t)));
  };

  const toggleSpeaker = (id: string) => {
    setTurns(
      turns.map((t) => {
        if (t.id === id) {
          const nextSpeaker = t.speaker === speaker1.name ? speaker2.name : speaker1.name;
          return {
            ...t,
            speaker: nextSpeaker,
            style: nextSpeaker === speaker1.name ? speaker1.style : speaker2.style,
          };
        }
        return t;
      })
    );
  };

  const insertTagToActiveTurn = (tag: string) => {
    const targetTurn = turns.find((t) => t.id === activeTurnId) || turns[turns.length - 1];
    if (!targetTurn) return;

    updateTurnText(targetTurn.id, targetTurn.text + tag);
  };

  const loadPreset = (preset: typeof DEFAULT_DIALOGUE_PRESETS[number]) => {
    setSpeaker1(preset.s1);
    setSpeaker2(preset.s2);
    setTurns(preset.turns);
    setActiveTurnId(preset.turns[0].id);
  };

  const handleGenerateDialogue = async () => {
    // Validate
    const invalidTurn = turns.find((t) => !t.text.trim());
    if (invalidTurn) {
      setErrorMessage('Please provide text for all dialogue turns before generating.');
      return;
    }

    setErrorMessage(null);
    setIsGenerating(true);

    try {
      const response = await apiFetch('/api/tts/dialogue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          speaker1,
          speaker2,
          turns,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Dialogue audio generation failed');
      }

      const newItem: GeneratedAudioItem = {
        id: `dialogue-${Date.now()}`,
        title: `${speaker1.name} & ${speaker2.name} Dialogue`,
        text: turns.map((t) => `${t.speaker}: ${t.text}`).join('\n\n'),
        audioBase64: data.audioBase64,
        mimeType: data.mimeType || 'audio/wav',
        voice: `${speaker1.voice} & ${speaker2.voice}`,
        model: 'gemini-3.8-flash-tts',
        style: `Dual-Speaker Screenplay (${speaker1.name} + ${speaker2.name})`,
        timestamp: Date.now(),
        isDialogue: true,
        dialogueTurns: turns,
      };

      onAudioGenerated(newItem);
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'Failed to generate dialogue audio.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAIDialogueScript = async () => {
    setIsGeneratingIdea(true);
    setErrorMessage(null);

    try {
      const response = await apiFetch('/api/script/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate',
          mode: 'dialogue',
          prompt: topicInput.trim() || 'A lively conversation between two tech enthusiasts discussing speech AI',
        }),
      });

      const data = await response.json();
      if (data.isJson && data.result?.turns) {
        if (data.result.speaker1?.name) {
          setSpeaker1((prev) => ({
            ...prev,
            name: data.result.speaker1.name,
            style: data.result.speaker1.style || prev.style,
          }));
        }
        if (data.result.speaker2?.name) {
          setSpeaker2((prev) => ({
            ...prev,
            name: data.result.speaker2.name,
            style: data.result.speaker2.style || prev.style,
          }));
        }

        const newTurns = data.result.turns.map((t: any, idx: number) => ({
          id: (Date.now() + idx).toString(),
          speaker: t.speaker,
          text: t.text,
          style: t.style,
        }));
        setTurns(newTurns);
        if (newTurns[0]) setActiveTurnId(newTurns[0].id);
      }
    } catch (err: any) {
      setErrorMessage('Could not generate dialogue script: ' + err.message);
    } finally {
      setIsGeneratingIdea(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Dual Speaker Setup Card */}
      <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-5 backdrop-blur-md space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/60 pb-3">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-indigo-400" />
            <div>
              <h3 className="font-semibold text-slate-100 text-sm">Dual Speaker Configuration</h3>
              <p className="text-xs text-slate-400">Powered by Gemini 3.8 Flash TTS with multi-speaker acoustic staging</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-400 mr-1">Presets:</span>
            {DEFAULT_DIALOGUE_PRESETS.map((p) => (
              <button
                key={p.title}
                type="button"
                onClick={() => loadPreset(p)}
                className="rounded-lg border border-slate-800 bg-slate-800/70 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
              >
                {p.title}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Speaker 1 Card */}
          <div className="rounded-xl border border-indigo-500/20 bg-indigo-950/20 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">Speaker 1</span>
              <span className="rounded bg-indigo-500/20 px-2 py-0.5 text-xs font-medium text-indigo-300">
                {speaker1.voice}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-semibold text-slate-400">Name</label>
                <input
                  type="text"
                  value={speaker1.name}
                  onChange={(e) => setSpeaker1({ ...speaker1, name: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-400">Voice</label>
                <select
                  value={speaker1.voice}
                  onChange={(e) => setSpeaker1({ ...speaker1, voice: e.target.value as VoiceId })}
                  className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
                >
                  {VOICES.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({v.gender} - {v.character.split(',')[0]})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-400">Voice Persona / Emotion</label>
              <input
                type="text"
                value={speaker1.style}
                onChange={(e) => setSpeaker1({ ...speaker1, style: e.target.value })}
                placeholder="e.g. Enthusiastic, curious, upbeat"
                className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Speaker 2 Card */}
          <div className="rounded-xl border border-teal-500/20 bg-teal-950/20 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-teal-400">Speaker 2</span>
              <span className="rounded bg-teal-500/20 px-2 py-0.5 text-xs font-medium text-teal-300">
                {speaker2.voice}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-semibold text-slate-400">Name</label>
                <input
                  type="text"
                  value={speaker2.name}
                  onChange={(e) => setSpeaker2({ ...speaker2, name: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-white focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-400">Voice</label>
                <select
                  value={speaker2.voice}
                  onChange={(e) => setSpeaker2({ ...speaker2, voice: e.target.value as VoiceId })}
                  className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-white focus:border-teal-500 focus:outline-none"
                >
                  {VOICES.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({v.gender} - {v.character.split(',')[0]})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-400">Voice Persona / Emotion</label>
              <input
                type="text"
                value={speaker2.style}
                onChange={(e) => setSpeaker2({ ...speaker2, style: e.target.value })}
                placeholder="e.g. Calm, reflective, analytical"
                className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 focus:border-teal-500 focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* AI Screenplay Writer Helper */}
      <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-4 backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-400">
            <Sparkles className="h-4 w-4" />
            <span>AI Screenplay Assistant:</span>
          </div>
          <input
            type="text"
            value={topicInput}
            onChange={(e) => setTopicInput(e.target.value)}
            placeholder="Topic prompt (e.g. Exploring quantum computing breakthroughs, Coffee shop humor...)"
            className="flex-1 min-w-[200px] rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleAIDialogueScript}
            disabled={isGeneratingIdea}
            className="flex items-center gap-1.5 rounded-lg bg-indigo-600/80 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-600 transition-colors disabled:opacity-50"
          >
            {isGeneratingIdea ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Wand2 className="h-3.5 w-3.5" />
            )}
            <span>Generate Script</span>
          </button>
        </div>
      </div>

      {/* Screenplay Turn Editor */}
      <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-5 backdrop-blur-md space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800/60 pb-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-indigo-400" />
            <h4 className="font-semibold text-sm text-slate-200">Screenplay Dialogue Turns</h4>
            <span className="text-xs text-slate-500">({turns.length} turns)</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => addTurn(speaker1.name)}
              className="flex items-center gap-1 rounded-lg border border-indigo-500/30 bg-indigo-950/30 px-2.5 py-1 text-xs font-medium text-indigo-300 hover:bg-indigo-900/40 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>+ {speaker1.name}</span>
            </button>
            <button
              type="button"
              onClick={() => addTurn(speaker2.name)}
              className="flex items-center gap-1 rounded-lg border border-teal-500/30 bg-teal-950/30 px-2.5 py-1 text-xs font-medium text-teal-300 hover:bg-teal-900/40 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>+ {speaker2.name}</span>
            </button>
          </div>
        </div>

        {/* Vocal Burst Helpers */}
        <VocalBurstHelper onInsertTag={insertTagToActiveTurn} isDialogueMode={true} />

        {/* Turn Cards List */}
        <div className="space-y-3">
          {turns.map((turn, index) => {
            const isSpeaker1 = turn.speaker === speaker1.name;
            const isActive = activeTurnId === turn.id;

            return (
              <div
                key={turn.id}
                onClick={() => setActiveTurnId(turn.id)}
                className={`rounded-xl border p-3.5 transition-all ${
                  isActive
                    ? 'border-indigo-500/60 bg-slate-950/80 shadow-md ring-1 ring-indigo-500/30'
                    : 'border-slate-800 bg-slate-950/40 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono text-slate-500">#{index + 1}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSpeaker(turn.id);
                      }}
                      className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-all ${
                        isSpeaker1
                          ? 'bg-indigo-500/20 text-indigo-300 hover:bg-indigo-500/30'
                          : 'bg-teal-500/20 text-teal-300 hover:bg-teal-500/30'
                      }`}
                      title="Click to toggle speaker"
                    >
                      <span>{turn.speaker}</span>
                      <span className="text-[10px] text-slate-400">
                        ({isSpeaker1 ? speaker1.voice : speaker2.voice})
                      </span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    {turns.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeTurn(turn.id);
                        }}
                        className="rounded p-1 text-slate-500 hover:bg-slate-800 hover:text-rose-400 transition-colors"
                        title="Remove turn"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <textarea
                  value={turn.text}
                  onChange={(e) => updateTurnText(turn.id, e.target.value)}
                  rows={2}
                  placeholder={`Dialogue for ${turn.speaker}...`}
                  className="w-full resize-none rounded-lg border border-slate-800 bg-slate-900/60 p-2.5 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            );
          })}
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
            onClick={handleGenerateDialogue}
            disabled={isGenerating}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-teal-500 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition-all hover:shadow-indigo-500/40 hover:brightness-110 active:scale-[0.99] disabled:opacity-50"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>Synthesizing Multi-Speaker Dialogue...</span>
              </>
            ) : (
              <>
                <Mic className="h-5 w-5" />
                <span>
                  Generate Dialogue Audio ({speaker1.name} & {speaker2.name})
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
