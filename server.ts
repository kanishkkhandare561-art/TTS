import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json({ limit: '15mb' }));

// Initialize Gemini Client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const VALID_VOICES = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'] as const;
type VoiceName = typeof VALID_VOICES[number];

// Helper to normalize voice name
function sanitizeVoice(voice?: string): VoiceName {
  if (voice && VALID_VOICES.includes(voice as VoiceName)) {
    return voice as VoiceName;
  }
  return 'Kore';
}

/**
 * Single Speaker TTS Generation
 */
app.post('/api/tts/generate', async (req: Request, res: Response) => {
  try {
    const { text, voice, model, style } = req.body;

    if (!text || typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ error: 'Text content is required for TTS generation.' });
    }

    const selectedVoice = sanitizeVoice(voice);
    const selectedModel =
      model === 'gemini-3.8-flash-tts'
        ? 'gemini-3.8-flash-tts'
        : 'gemini-3.8-flash-lite-tts';

    const partPayload: { text: string; speechMetadata?: { style?: string } } = {
      text: text.trim(),
    };

    if (style && typeof style === 'string' && style.trim()) {
      partPayload.speechMetadata = {
        style: style.trim(),
      };
    }

    const response = await ai.models.generateContent({
      model: selectedModel,
      contents: [
        {
          role: 'user',
          parts: [partPayload],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: selectedVoice },
          },
        },
      },
    });

    const base64Audio =
      response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

    if (!base64Audio) {
      return res.status(502).json({
        error: 'The AI model completed the request but did not return audio data.',
      });
    }

    return res.json({
      success: true,
      audioBase64: base64Audio,
      mimeType: 'audio/wav',
      voice: selectedVoice,
      model: selectedModel,
      charCount: text.length,
      timestamp: Date.now(),
    });
  } catch (error: any) {
    console.error('Error generating single-speaker TTS:', error);
    return res.status(500).json({
      error: error?.message || 'Failed to generate speech. Please check your text and try again.',
    });
  }
});

/**
 * Dual Speaker Dialogue TTS Generation (gemini-3.8-flash-tts)
 */
app.post('/api/tts/dialogue', async (req: Request, res: Response) => {
  try {
    const { speaker1, speaker2, turns } = req.body;

    if (!speaker1?.name || !speaker2?.name) {
      return res.status(400).json({ error: 'Both speaker 1 and speaker 2 definitions are required.' });
    }

    if (!Array.isArray(turns) || turns.length === 0) {
      return res.status(400).json({ error: 'At least one dialogue turn is required.' });
    }

    const voice1 = sanitizeVoice(speaker1.voice);
    let voice2 = sanitizeVoice(speaker2.voice);
    if (voice1 === voice2) {
      // Default to different voices if identical
      voice2 = voice1 === 'Puck' ? 'Kore' : 'Puck';
    }

    const s1Name = speaker1.name.trim();
    const s2Name = speaker2.name.trim();

    // Map turns to Gemini speech parts
    const parts = turns.map((t: any) => {
      const isS1 = (t.speaker || '').trim().toLowerCase() === s1Name.toLowerCase();
      const currentSpeaker = isS1 ? s1Name : s2Name;
      const cleanText = (t.text || '').trim();
      const speechStyle = t.style || (isS1 ? speaker1.style : speaker2.style);

      return {
        text: `${currentSpeaker}: ${cleanText}`,
        speechMetadata: {
          speaker: currentSpeaker,
          style: speechStyle ? speechStyle.trim() : undefined,
        },
      };
    });

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash-tts',
      contents: [
        {
          role: 'user',
          parts,
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          multiSpeakerVoiceConfig: {
            speakerVoiceConfigs: [
              {
                speaker: s1Name,
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: voice1 },
                },
              },
              {
                speaker: s2Name,
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: voice2 },
                },
              },
            ],
          },
        },
      },
    });

    const base64Audio =
      response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

    if (!base64Audio) {
      return res.status(502).json({
        error: 'No audio stream returned from Gemini for dialogue.',
      });
    }

    return res.json({
      success: true,
      audioBase64: base64Audio,
      mimeType: 'audio/wav',
      model: 'gemini-3.8-flash-tts',
      turnsCount: turns.length,
      speakers: [
        { name: s1Name, voice: voice1 },
        { name: s2Name, voice: voice2 },
      ],
      timestamp: Date.now(),
    });
  } catch (error: any) {
    console.error('Error generating dialogue TTS:', error);
    return res.status(500).json({
      error: error?.message || 'Failed to generate dialogue speech. Please verify dialogue format and try again.',
    });
  }
});

/**
 * Script Polish / Generation Assistant (gemini-3.8-flash)
 */
app.post('/api/script/assist', async (req: Request, res: Response) => {
  try {
    const { action, prompt, text, mode } = req.body;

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
      return res.status(400).json({ error: 'Invalid assistant action requested.' });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: userPrompt,
      config: {
        systemInstruction,
        responseMimeType: mode === 'dialogue' && action === 'generate' ? 'application/json' : 'text/plain',
      },
    });

    const result = response.text || '';
    if (mode === 'dialogue' && action === 'generate') {
      try {
        const parsed = JSON.parse(result);
        return res.json({ result: parsed, isJson: true });
      } catch {
        return res.json({ result, isJson: false });
      }
    }

    return res.json({ result: result.trim(), isJson: false });
  } catch (error: any) {
    console.error('Error in script assist:', error);
    return res.status(500).json({
      error: error?.message || 'Script assistant failed. Please try again.',
    });
  }
});

// Setup server with Vite middleware
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TTS Studio Server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal error starting server:', err);
  process.exit(1);
});
