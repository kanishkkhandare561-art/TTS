export type VoiceId = 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';

export interface VoiceProfile {
  id: VoiceId;
  name: string;
  gender: 'Male' | 'Female' | 'Neutral';
  character: string;
  tags: string[];
  bestFor: string;
  sampleQuote: string;
  avatarColor: string;
}

export interface GeneratedAudioItem {
  id: string;
  title: string;
  text: string;
  audioBase64: string;
  mimeType: string;
  voice: VoiceId | string;
  model: 'gemini-3.8-flash-lite-tts' | 'gemini-3.8-flash-tts';
  style?: string;
  timestamp: number;
  duration?: number;
  isDialogue?: boolean;
  dialogueTurns?: { speaker: string; text: string; style?: string }[];
}

export interface DialogueTurn {
  id: string;
  speaker: string;
  text: string;
  style?: string;
}

export interface SpeakerConfig {
  name: string;
  voice: VoiceId;
  style: string;
}

export const VOICES: VoiceProfile[] = [
  {
    id: 'Kore',
    name: 'Kore',
    gender: 'Female',
    character: 'Warm, versatile, articulate & calming',
    tags: ['Warm', 'Clear', 'Narrative', 'Empathetic'],
    bestFor: 'Audiobooks, Guided Meditation, Customer Care, Documentaries',
    sampleQuote: "Welcome to our sanctuary. Take a gentle breath in, and let's explore together.",
    avatarColor: 'from-emerald-500 to-teal-700',
  },
  {
    id: 'Puck',
    name: 'Puck',
    gender: 'Male',
    character: 'Playful, lively, energetic & expressive',
    tags: ['Lively', 'Dynamic', 'Upbeat', 'Youthful'],
    bestFor: 'Podcasts, Gaming, Commercials, Kids Stories, YouTube Videos',
    sampleQuote: "Hey everyone! Buckle up, because today's discovery is going to blow your mind!",
    avatarColor: 'from-amber-500 to-orange-600',
  },
  {
    id: 'Charon',
    name: 'Charon',
    gender: 'Male',
    character: 'Deep, resonant, authoritative & steady',
    tags: ['Deep', 'Authoritative', 'Cinematic', 'Serious'],
    bestFor: 'Movie Trailers, Historical Documentaries, Keynotes, Deep Voiceovers',
    sampleQuote: "In the depths of space and time, few decisions echo louder than the first step into the unknown.",
    avatarColor: 'from-blue-600 to-indigo-800',
  },
  {
    id: 'Zephyr',
    name: 'Zephyr',
    gender: 'Female',
    character: 'Gentle, light, soothing & airy',
    tags: ['Gentle', 'Airy', 'Serene', 'Modern'],
    bestFor: 'E-learning, Calm Assistants, Ambient Narration, Sleep Stories',
    sampleQuote: "Notice the soft glow of twilight as the world quietly settles into rest.",
    avatarColor: 'from-cyan-400 to-sky-600',
  },
  {
    id: 'Fenrir',
    name: 'Fenrir',
    gender: 'Male',
    character: 'Sharp, bold, commanding & intense',
    tags: ['Bold', 'Commanding', 'Direct', 'Energetic'],
    bestFor: 'Action Promos, Tech Breakthroughs, Sports, Dynamic Announcements',
    sampleQuote: "Power, precision, and peak performance. It's time to break every boundary.",
    avatarColor: 'from-purple-600 to-rose-700',
  },
];

export const STYLE_PRESETS = [
  { label: 'Natural & Balanced', value: 'Natural, conversational, neutral pacing and clear articulation' },
  { label: 'Warm Documentary', value: 'Warm, engaging, thoughtful documentary narrator with subtle reflective pauses' },
  { label: 'Breaking News Anchor', value: 'Crisp, urgent, professional television news anchor' },
  { label: 'Bedtime Story / Whisper', value: 'Whispered, intimate, soft, soothing bedtime story for deep relaxation' },
  { label: 'Energetic Tech Keynote', value: 'Dynamic, confident, inspiring tech founder on stage introducing revolutionary breakthrough' },
  { label: 'Commercial Radiance', value: 'Bright, persuasive, upbeat radio commercial voice with genuine excitement' },
  { label: 'Sci-Fi Space AI', value: 'Cool, precise, calm artificial intelligence interface aboard an orbital spacecraft' },
  { label: 'Meditative Breathwork', value: 'Ultra-slow, serene, mindful meditation guide with deep calming breaths' },
];

export const SAMPLE_SCRIPTS = [
  {
    title: 'Cosmic Journey',
    category: 'Narration',
    voice: 'Charon' as VoiceId,
    style: 'Deep, atmospheric, cinematic documentary narrator',
    text: 'Beyond the orbit of Neptune, billions of icy relics drift in silence. These are the messengers of the ancient solar system, holding secrets from four billion years ago.',
  },
  {
    title: 'Mindful Breathing',
    category: 'Wellness',
    voice: 'Kore' as VoiceId,
    style: 'Soothing, gentle, slow and warm meditation guide',
    text: 'Gently close your eyes. Inhale deeply through your nose for four counts... feel your shoulders drop... and slowly release all tension with a peaceful exhale.',
  },
  {
    title: 'Tech Launch',
    category: 'Keynote',
    voice: 'Puck' as VoiceId,
    style: 'Excited, visionary, vibrant presenter',
    text: 'Today, we are completely rethinking the boundary between human intent and machine generation. Welcome to real-time, emotional speech synthesis that truly feels alive.',
  },
  {
    title: 'Breaking News',
    category: 'Broadcast',
    voice: 'Fenrir' as VoiceId,
    style: 'Authoritative, sharp, fast-paced news update',
    text: 'Good evening. Markets closed at record highs today following unprecedented milestones in clean energy infrastructure and next-generation battery technology.',
  },
];
