/**
 * API bridge.
 *
 * When the app runs with `server.ts` (AI Studio / local Node), requests go to the
 * Express `/api/*` routes as before.
 *
 * When the app is a static build (GitHub Pages), there is no server, so the same
 * requests are handled here in the browser with the user's own Gemini API key,
 * which is kept only in this browser's localStorage.
 */
import { GoogleGenAI } from '@google/genai';

export const IS_STATIC_SITE = import.meta.env.VITE_STATIC_SITE === 'true';
const KEY_STORAGE = 'auratts_gemini_api_key';

export function getApiKey(): string {
  try {
    return localStorage.getItem(KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

export function setApiKey(key: string) {
  try {
    if (key.trim()) localStorage.setItem(KEY_STORAGE, key.trim());
    else localStorage.removeItem(KEY_STORAGE);
  } catch {
    // ignore storage errors
  }
  window.dispatchEvent(new Event('auratts-key-changed'));
}

const VALID_VOICES = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'] as const;
type VoiceName = (typeof VALID_VOICES)[number];

function sanitizeVoice(voice?: string): VoiceName {
  return voice && VALID_VOICES.includes(voice as VoiceName) ? (voice as VoiceName) : 'Kore';
}

/** Gemini TTS returns raw 16-bit PCM; wrap it in a WAV header so browsers can play it. */
function toWavBase64(base64: string, mimeType?: string): string {
  if (mimeType && /wav/i.test(mimeType)) return base64;
  const rateMatch = mimeType?.match(/rate=(\d+)/);
  const sampleRate = rateMatch ? parseInt(rateMatch[1], 10) : 24000;
  const pcm = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  const header = new ArrayBuffer(44);
  const v = new DataView(header);
  const w = (o: number, s: string) => [...s].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
  w(0, 'RIFF');
  v.setUint32(4, 36 + pcm.length, true);
  w(8, 'WAVE');
  w(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  w(36, 'data');
  v.setUint32(40, pcm.length, true);
  const out = new Uint8Array(44 + pcm.length);
  out.set(new Uint8Array(header), 0);
  out.set(pcm, 44);
  let bin = '';
  for (let i = 0; i < out.length; i += 0x8000) {
    bin += String.fromCharCode(...out.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}

function client(): GoogleGenAI {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw Object.assign(
      new Error('Add your Gemini API key first (click "API Key" at the top right).'),
      { status: 401 }
    );
  }
  return new GoogleGenAI({ apiKey });
}

function audioFrom(response: any) {
  const part = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
  if (!part?.data) return null;
  return toWavBase64(part.data, part.mimeType);
}

async function handleGenerate(body: any) {
  const { text, voice, model, style } = body;
  if (!text || typeof text !== 'string' || !text.trim()) {
    throw Object.assign(new Error('Text content is required for TTS generation.'), { status: 400 });
  }
  const selectedVoice = sanitizeVoice(voice);
  const selectedModel =
    model === 'gemini-3.8-flash-tts' ? 'gemini-3.8-flash-tts' : 'gemini-3.8-flash-lite-tts';
  const part: any = { text: text.trim() };
  if (style && typeof style === 'string' && style.trim()) part.speechMetadata = { style: style.trim() };

  const response = await client().models.generateContent({
    model: selectedModel,
    contents: [{ role: 'user', parts: [part] }],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: selectedVoice } } },
    },
  } as any);
  const audioBase64 = audioFrom(response);
  if (!audioBase64) {
    throw Object.assign(new Error('The AI model completed the request but did not return audio data.'), { status: 502 });
  }
  return {
    success: true,
    audioBase64,
    mimeType: 'audio/wav',
    voice: selectedVoice,
    model: selectedModel,
    charCount: text.length,
    timestamp: Date.now(),
  };
}

async function handleDialogue(body: any) {
  const { speaker1, speaker2, turns } = body;
  if (!speaker1?.name || !speaker2?.name) {
    throw Object.assign(new Error('Both speaker 1 and speaker 2 definitions are required.'), { status: 400 });
  }
  if (!Array.isArray(turns) || turns.length === 0) {
    throw Object.assign(new Error('At least one dialogue turn is required.'), { status: 400 });
  }
  const voice1 = sanitizeVoice(speaker1.voice);
  let voice2 = sanitizeVoice(speaker2.voice);
  if (voice1 === voice2) voice2 = voice1 === 'Puck' ? 'Kore' : 'Puck';
  const s1Name = speaker1.name.trim();
  const s2Name = speaker2.name.trim();

  const parts = turns.map((t: any) => {
    const isS1 = (t.speaker || '').trim().toLowerCase() === s1Name.toLowerCase();
    const current = isS1 ? s1Name : s2Name;
    const speechStyle = t.style || (isS1 ? speaker1.style : speaker2.style);
    return {
      text: `${current}: ${(t.text || '').trim()}`,
      speechMetadata: { speaker: current, style: speechStyle ? speechStyle.trim() : undefined },
    };
  });

  const response = await client().models.generateContent({
    model: 'gemini-3.8-flash-tts',
    contents: [{ role: 'user', parts }],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        multiSpeakerVoiceConfig: {
          speakerVoiceConfigs: [
            { speaker: s1Name, voiceConfig: { prebuiltVoiceConfig: { voiceName: voice1 } } },
            { speaker: s2Name, voiceConfig: { prebuiltVoiceConfig: { voiceName: voice2 } } },
          ],
        },
      },
    },
  } as any);
  const audioBase64 = audioFrom(response);
  if (!audioBase64) {
    throw Object.assign(new Error('No audio stream returned from Gemini for dialogue.'), { status: 502 });
  }
  return {
    success: true,
    audioBase64,
    mimeType: 'audio/wav',
    model: 'gemini-3.8-flash-tts',
    turnsCount: turns.length,
    speakers: [
      { name: s1Name, voice: voice1 },
      { name: s2Name, voice: voice2 },
    ],
    timestamp: Date.now(),
  };
}

async function handleAssist(body: any) {
  const { action, prompt, text, mode } = body;
  let systemInstruction = '';
  let userPrompt = '';

  if (action === 'generate') {
    if (mode === 'dialogue') {
      systemInstruction = `You are a scriptwriter for high-quality podcasts and audio screenplays.
Create an engaging 4-turn dialogue between two speakers: Alex and Sam.
Include realistic vocal bursts like <laugh>, <breath>, <gasp> and natural backchanneling like |yeah|, |mhm|, |right| sparingly to make it sound authentic.
Format your output as valid JSON with format:
{
  "topic": "string",
  "speaker1": { "name": "Alex", "style": "Enthusiastic and inquisitive" },
  "speaker2": { "name": "Sam", "style": "Calm, reflective and insightful" },
  "turns": [
    { "speaker": "Alex", "text": "...", "style": "..." },
    { "speaker": "Sam", "text": "...", "style": "..." }
  ]
}`;
      userPrompt = `Write a compelling 4-6 turn dialogue about: ${prompt || 'The future of artificial intelligence in audio storytelling'}`;
    } else {
      systemInstruction = `You are an expert voice copywriter. Write a 2 to 4 sentence script tailored for voice actors and speech synthesis. Write clearly, rhythmically, and naturally for the ear. Avoid complex acronyms without phonetics. Output only the speech script without stage directions or quotes.`;
      userPrompt = `Write a voice script about: ${prompt || 'A morning mindfulness wake-up message'}`;
    }
  } else if (action === 'enhance') {
    systemInstruction = `You are an audio voice director. Enhance the provided text to sound more natural when spoken aloud.
Optimize sentence cadences, punctuation pauses (commas, ellipses), and tone. Do not change the original message's core meaning.
Output ONLY the enhanced text, with no markdown quotes or extra explanations.`;
    userPrompt = `Enhance this text for speech synthesis:\n\n${text}`;
  } else {
    throw Object.assign(new Error('Invalid assistant action requested.'), { status: 400 });
  }

  const isJson = mode === 'dialogue' && action === 'generate';
  const response = await client().models.generateContent({
    model: 'gemini-3.8-flash',
    contents: userPrompt,
    config: { systemInstruction, responseMimeType: isJson ? 'application/json' : 'text/plain' },
  });
  const result = response.text || '';
  if (isJson) {
    try {
      return { result: JSON.parse(result), isJson: true };
    } catch {
      return { result, isJson: false };
    }
  }
  return { result: result.trim(), isJson: false };
}

const ROUTES: Record<string, (body: any) => Promise<any>> = {
  '/api/tts/generate': handleGenerate,
  '/api/tts/dialogue': handleDialogue,
  '/api/script/assist': handleAssist,
};

/** Drop-in replacement for `fetch` on the app's `/api/*` routes. */
export async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  if (!IS_STATIC_SITE) return fetch(path, init);

  const handler = ROUTES[path];
  if (!handler) return new Response(JSON.stringify({ error: 'Unknown API route' }), { status: 404 });
  try {
    const body = init?.body ? JSON.parse(String(init.body)) : {};
    const data = await handler(body);
    return new Response(JSON.stringify(data), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err?.message || 'Request failed' }), {
      status: err?.status || 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
