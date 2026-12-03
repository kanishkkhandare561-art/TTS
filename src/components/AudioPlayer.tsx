import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Download,
  Share2,
  Sparkles,
  Check,
  FastForward,
  Rewind,
} from 'lucide-react';
import { GeneratedAudioItem } from '../types';

interface AudioPlayerProps {
  item: GeneratedAudioItem | null;
  onClear?: () => void;
}

export const AudioPlayer: React.FC<AudioPlayerProps> = ({ item }) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [volume, setVolume] = useState<number>(1);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [copied, setCopied] = useState<boolean>(false);

  // Audio Context state
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);

  // Update source when item changes
  useEffect(() => {
    if (!item?.audioBase64) return;

    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
      setCurrentTime(0);

      const audioSrc = `data:${item.mimeType || 'audio/wav'};base64,${item.audioBase64}`;
      audioRef.current.src = audioSrc;
      audioRef.current.load();

      // Autoplay on newly generated item
      const playPromise = audioRef.current.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => setIsPlaying(true))
          .catch(() => {
            // Browser autoplay policy might block without user interaction
            setIsPlaying(false);
          });
      }
    }
  }, [item?.id, item?.audioBase64]);

  // Audio visualizer setup
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let localAudioCtx: AudioContext | null = audioCtxRef.current;

    const setupAudioGraph = () => {
      if (!audioRef.current) return;
      if (!audioCtxRef.current) {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioContextClass) return;
        localAudioCtx = new AudioContextClass();
        audioCtxRef.current = localAudioCtx;
      }

      if (!analyserRef.current && localAudioCtx) {
        const analyser = localAudioCtx.createAnalyser();
        analyser.fftSize = 128;
        analyserRef.current = analyser;

        try {
          if (!sourceNodeRef.current && audioRef.current) {
            const source = localAudioCtx.createMediaElementSource(audioRef.current);
            source.connect(analyser);
            analyser.connect(localAudioCtx.destination);
            sourceNodeRef.current = source;
          }
        } catch {
          // Cross-origin or already connected fallback
        }
      }
    };

    const renderWave = () => {
      animationFrameRef.current = requestAnimationFrame(renderWave);

      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      // Background subtle grid lines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.lineWidth = 1;
      for (let y = 10; y < height; y += 15) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      if (analyserRef.current && isPlaying) {
        const bufferLength = analyserRef.current.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        analyserRef.current.getByteFrequencyData(dataArray);

        const barWidth = (width / bufferLength) * 2;
        let x = 0;

        for (let i = 0; i < bufferLength; i++) {
          const barHeight = (dataArray[i] / 255) * (height * 0.85);

          const gradient = ctx.createLinearGradient(0, height, 0, height - barHeight);
          gradient.addColorStop(0, '#6366f1');
          gradient.addColorStop(0.5, '#a855f7');
          gradient.addColorStop(1, '#38bdf8');

          ctx.fillStyle = gradient;
          ctx.beginPath();
          ctx.roundRect(x, height - barHeight, barWidth - 2, barHeight, [3, 3, 0, 0]);
          ctx.fill();

          x += barWidth;
        }
      } else {
        // Simulated idle subtle breathing wave
        const now = Date.now() / 1000;
        const barsCount = 36;
        const barWidth = width / barsCount;

        for (let i = 0; i < barsCount; i++) {
          const seed = Math.sin(i * 0.3 + now * (isPlaying ? 5 : 1));
          const idleHeight = isPlaying ? 25 + Math.abs(seed) * 25 : 8 + Math.abs(seed) * 8;

          ctx.fillStyle = isPlaying ? 'rgba(168, 85, 247, 0.7)' : 'rgba(100, 116, 139, 0.35)';
          ctx.beginPath();
          ctx.roundRect(
            i * barWidth + 2,
            height / 2 - idleHeight / 2,
            barWidth - 4,
            idleHeight,
            2
          );
          ctx.fill();
        }
      }
    };

    setupAudioGraph();
    renderWave();

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isPlaying]);

  const togglePlay = async () => {
    if (!audioRef.current || !item?.audioBase64) return;

    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      await audioCtxRef.current.resume();
    }

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      try {
        await audioRef.current.play();
        setIsPlaying(true);
      } catch (err) {
        console.error('Playback error:', err);
      }
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration || 0);
    }
  };

  const handleEnded = () => {
    setIsPlaying(false);
    setCurrentTime(0);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = parseFloat(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = newTime;
      setCurrentTime(newTime);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVol = parseFloat(e.target.value);
    setVolume(newVol);
    if (audioRef.current) {
      audioRef.current.volume = newVol;
      setIsMuted(newVol === 0);
    }
  };

  const toggleMute = () => {
    if (audioRef.current) {
      if (isMuted) {
        audioRef.current.volume = volume || 0.8;
        setIsMuted(false);
      } else {
        audioRef.current.volume = 0;
        setIsMuted(true);
      }
    }
  };

  const changeSpeed = (rate: number) => {
    setPlaybackRate(rate);
    if (audioRef.current) {
      audioRef.current.playbackRate = rate;
    }
  };

  const skipSeconds = (seconds: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = Math.max(
        0,
        Math.min(duration, audioRef.current.currentTime + seconds)
      );
    }
  };

  const downloadWav = () => {
    if (!item?.audioBase64) return;
    const blob = b64toBlob(item.audioBase64, item.mimeType || 'audio/wav');
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const filename = `auratts_${item.voice.toLowerCase()}_${Date.now()}.wav`;
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const copyShareText = async () => {
    if (!item) return;
    try {
      await navigator.clipboard.writeText(
        `Generated with Gemini 3.8 TTS (${item.voice}):\n"${item.text}"`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const formatTime = (time: number) => {
    if (isNaN(time)) return '0:00';
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  // Convert base64 to Blob helper
  const b64toBlob = (b64Data: string, contentType = 'audio/wav') => {
    const byteCharacters = atob(b64Data);
    const byteArrays = [];
    for (let offset = 0; offset < byteCharacters.length; offset += 512) {
      const slice = byteCharacters.slice(offset, offset + 512);
      const byteNumbers = new Array(slice.length);
      for (let i = 0; i < slice.length; i++) {
        byteNumbers[i] = slice.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      byteArrays.push(byteArray);
    }
    return new Blob(byteArrays, { type: contentType });
  };

  if (!item) {
    return (
      <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-6 backdrop-blur-md">
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-400 ring-1 ring-indigo-500/20">
            <Sparkles className="h-7 w-7" />
          </div>
          <h3 className="text-base font-semibold text-slate-200">Studio Audio Monitor Ready</h3>
          <p className="mt-1 max-w-sm text-sm text-slate-400">
            Select a voice, write or enhance your script, and generate speech to hear high-fidelity output with the visualizer.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-indigo-500/30 bg-gradient-to-b from-slate-900/90 to-[#0d121f] p-6 shadow-2xl backdrop-blur-xl ring-1 ring-white/5">
      <audio
        ref={audioRef}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={handleEnded}
      />

      {/* Header Info */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 font-bold text-white shadow-md shadow-indigo-500/25">
            {item.voice.slice(0, 1)}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-white">{item.title || `${item.voice} Speech`}</h3>
              <span className="rounded-md bg-indigo-500/20 px-2 py-0.5 text-xs font-medium text-indigo-300 ring-1 ring-indigo-500/30">
                {item.voice}
              </span>
              <span className="rounded-md bg-slate-800 px-2 py-0.5 text-xs font-mono text-slate-400">
                24kHz WAV
              </span>
            </div>
            <p className="text-xs text-slate-400 line-clamp-1 max-w-md mt-0.5">
              {item.style || item.text}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={copyShareText}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700/60 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-700 hover:text-white"
            title="Copy script"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Share2 className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Share'}
          </button>
          <button
            onClick={downloadWav}
            className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm shadow-indigo-500/40 transition-all hover:bg-indigo-500 hover:shadow-indigo-500/60 active:scale-95"
          >
            <Download className="h-3.5 w-3.5" />
            Download .WAV
          </button>
        </div>
      </div>

      {/* Visualizer Canvas */}
      <div className="relative my-4 flex h-24 w-full items-center justify-center overflow-hidden rounded-xl border border-slate-800/60 bg-slate-950/70 p-2">
        <canvas
          ref={canvasRef}
          width={640}
          height={96}
          className="h-full w-full object-cover"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-slate-950/80 to-transparent" />
      </div>

      {/* Timeline Bar */}
      <div className="space-y-1.5">
        <div className="relative flex items-center">
          <input
            type="range"
            min={0}
            max={duration || 100}
            step={0.01}
            value={currentTime}
            onChange={handleSeek}
            className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-800 accent-indigo-500 transition-all focus:outline-none hover:bg-slate-700"
          />
        </div>
        <div className="flex justify-between text-xs font-mono text-slate-400">
          <span>{formatTime(currentTime)}</span>
          <div className="flex items-center gap-2">
            <span className="text-slate-500">Model: {item.model.replace('gemini-3.8-', '')}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>
      </div>

      {/* Master Controls */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
        {/* Playback action group */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => skipSeconds(-5)}
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
            title="Rewind 5s"
          >
            <Rewind className="h-4 w-4" />
          </button>

          <button
            onClick={togglePlay}
            className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-500/40 transition-transform hover:scale-105 active:scale-95"
          >
            {isPlaying ? <Pause className="h-5 w-5 fill-current" /> : <Play className="h-5 w-5 fill-current ml-0.5" />}
          </button>

          <button
            onClick={() => skipSeconds(5)}
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
            title="Forward 5s"
          >
            <FastForward className="h-4 w-4" />
          </button>

          <button
            onClick={() => {
              if (audioRef.current) {
                audioRef.current.currentTime = 0;
                setCurrentTime(0);
              }
            }}
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
            title="Replay from start"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>

        {/* Speed presets */}
        <div className="flex items-center rounded-lg border border-slate-800 bg-slate-950/60 p-1">
          {[0.75, 1, 1.25, 1.5, 2].map((rate) => (
            <button
              key={rate}
              onClick={() => changeSpeed(rate)}
              className={`rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                playbackRate === rate
                  ? 'bg-indigo-600 font-bold text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {rate}x
            </button>
          ))}
        </div>

        {/* Volume group */}
        <div className="flex items-center gap-2">
          <button
            onClick={toggleMute}
            className="text-slate-400 transition-colors hover:text-white"
          >
            {isMuted || volume === 0 ? (
              <VolumeX className="h-4 w-4 text-rose-400" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={isMuted ? 0 : volume}
            onChange={handleVolumeChange}
            className="h-1.5 w-20 cursor-pointer appearance-none rounded-lg bg-slate-800 accent-indigo-500 hover:bg-slate-700"
          />
        </div>
      </div>
    </div>
  );
};
