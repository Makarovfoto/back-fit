// Web Audio API sound synthesizer (4 selectable sound packs) & iOS-safe male-first Russian SpeechSynthesis

import { getState } from './storage.js';
import { getVoiceCue } from './voice-cues.js';

let audioCtx = null;
let ruVoice = null;
let speakTimer = null;
let systemEndTimer = null;
let activeVoiceSource = null;
let voicePlaybackToken = 0;
let voicesChangeListeners = [];

const MAX_BUFFER_CACHE = 24;
const bufferCache = new Map();
const pendingBufferFetches = new Map();

const MALE_VOICE_RE =
  /yuri|юрий|dmitr|дмитр|pavel|павел|maxim|максим|boris|борис|alekse|алексе|igor|игорь|nikol|никол|serge|серге|artem|артем|\bmale\b|ru-ru-x-rud|ru-ru-x-ruf/i;
const FEMALE_VOICE_RE =
  /milena|милена|katya|катя|irina|ирина|svetlana|светлана|elena|елена|tatyana|татьяна|dariya|дарья|olga|ольга|marina|марина|anna|анна|female|ru-ru-x-ruc|ru-ru-x-rue/i;

function ensureCtx() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function activePack(packOverride = null) {
  if (packOverride) return packOverride;
  return getState().economy?.activeSoundPack || 'default';
}

function canPlaySound(forceSound = false) {
  if (forceSound) return true;
  return Boolean(getState().audio?.sound);
}

export function isMaleVoiceName(name = '') {
  return MALE_VOICE_RE.test(name);
}

export function isFemaleVoiceName(name = '') {
  return FEMALE_VOICE_RE.test(name);
}

export function getRussianVoices() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const voices = window.speechSynthesis.getVoices() || [];
  return voices
    .filter((v) => v.lang && v.lang.toLowerCase().startsWith('ru'))
    .map((v) => ({
      voice: v,
      name: v.name,
      lang: v.lang,
      isMale: MALE_VOICE_RE.test(v.name),
      isFemale: FEMALE_VOICE_RE.test(v.name),
    }));
}

export function onVoicesUpdated(cb) {
  if (typeof cb === 'function') {
    voicesChangeListeners.push(cb);
  }
}

export function pickRussianVoice(preferredName = null) {
  const ruList = getRussianVoices();
  if (!ruList.length) return null;

  const targetName = preferredName ?? getState().audio?.voiceName ?? 'auto';
  if (targetName && targetName !== 'auto') {
    const exact = ruList.find((v) => v.name === targetName);
    if (exact) return exact.voice;
  }

  // Male-first priority order
  const premiumMale = ruList.find(
    (v) => v.isMale && /premium|enhanced|улучш|премиум|dmitr|дмитр|google/i.test(v.name)
  );
  if (premiumMale) return premiumMale.voice;

  const anyMale = ruList.find((v) => v.isMale);
  if (anyMale) return anyMale.voice;

  const nonFemale = ruList.find((v) => !v.isFemale);
  if (nonFemale) return nonFemale.voice;

  return ruList[0].voice;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    ruVoice = pickRussianVoice();
    voicesChangeListeners.forEach((cb) => {
      try {
        cb();
      } catch {
        // Ignore
      }
    });
  };
}

/**
 * Must be called synchronously inside a user tap/click handler so iOS Safari unlocks audio.
 */
export function unlockAudio() {
  const ctx = ensureCtx();
  if (ctx) {
    try {
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
    } catch {
      // Ignore
    }
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    ruVoice = pickRussianVoice();
    try {
      const warm = new SpeechSynthesisUtterance('');
      warm.volume = 0;
      window.speechSynthesis.speak(warm);
    } catch {
      // Ignore
    }
  }
}

function tone({
  freq = 440,
  duration = 0.12,
  type = 'sine',
  gain = 0.22,
  delay = 0,
  endFreq = null,
  forceSound = false,
}) {
  if (!canPlaySound(forceSound)) return;
  const ctx = ensureCtx();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
  }

  amp.gain.setValueAtTime(0.0001, now);
  amp.gain.exponentialRampToValueAtTime(gain, now + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.025);
}

function noiseBurst({ duration = 0.045, filterFreq = 1100, q = 3.5, gain = 0.22, delay = 0, forceSound = false }) {
  if (!canPlaySound(forceSound)) return;
  const ctx = ensureCtx();
  if (!ctx) return;

  const sampleCount = Math.max(128, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }

  const now = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(filterFreq, now);
  filter.Q.setValueAtTime(q, now);

  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.001, now);
  amp.gain.exponentialRampToValueAtTime(gain, now + 0.004);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  src.connect(filter);
  filter.connect(amp);
  amp.connect(ctx.destination);
  src.start(now);
  src.stop(now + duration + 0.02);
}

function ringGong(delay = 0, duration = 0.85, baseGain = 0.17, forceSound = false) {
  const partials = [
    { freq: 420, gain: baseGain },
    { freq: 890, gain: baseGain * 0.72 },
    { freq: 1340, gain: baseGain * 0.45 },
    { freq: 1980, gain: baseGain * 0.28 },
  ];
  partials.forEach((p) => {
    tone({
      freq: p.freq,
      duration,
      type: 'sine',
      gain: p.gain,
      delay,
      forceSound,
    });
  });
}

function zenBowl(baseFreq = 220, duration = 0.9, gain = 0.19, delay = 0, forceSound = false) {
  tone({ freq: baseFreq, duration, type: 'sine', gain, delay, forceSound });
  tone({ freq: baseFreq + 1.8, duration, type: 'sine', gain: gain * 0.8, delay, forceSound });
  tone({ freq: baseFreq * 2.76, duration: duration * 0.65, type: 'sine', gain: gain * 0.28, delay, forceSound });
}

export function playTick(secondsLeft = 3, packOverride = null, forceSound = false) {
  const pack = activePack(packOverride);
  if (pack === 'retro') {
    const freq = secondsLeft === 1 ? 1046.5 : 784;
    tone({ freq, duration: 0.08, type: 'square', gain: 0.14, forceSound });
    return;
  }
  if (pack === 'boxing') {
    const freq = secondsLeft === 1 ? 1150 : 860;
    noiseBurst({ duration: 0.032, filterFreq: 1600, q: 4, gain: 0.16, forceSound });
    tone({ freq, endFreq: 420, duration: 0.055, type: 'triangle', gain: 0.18, forceSound });
    return;
  }
  if (pack === 'zen') {
    const freq = secondsLeft === 1 ? 660 : 528;
    tone({ freq, duration: 0.16, type: 'sine', gain: 0.16, forceSound });
    return;
  }
  const freq = secondsLeft === 1 ? 880 : 660;
  tone({ freq, duration: 0.09, type: 'triangle', gain: 0.22, forceSound });
}

export function playWarn10(packOverride = null, forceSound = false) {
  const pack = activePack(packOverride);
  if (pack === 'boxing') {
    [0, 0.11, 0.22].forEach((d) => {
      noiseBurst({ duration: 0.038, filterFreq: 1350, q: 5, gain: 0.24, delay: d, forceSound });
      tone({ freq: 950, endFreq: 380, duration: 0.045, type: 'triangle', gain: 0.2, delay: d, forceSound });
    });
    return;
  }
  if (pack === 'retro') {
    tone({ freq: 587.33, duration: 0.06, type: 'square', gain: 0.13, delay: 0, forceSound });
    tone({ freq: 783.99, duration: 0.07, type: 'square', gain: 0.13, delay: 0.08, forceSound });
    return;
  }
  if (pack === 'zen') {
    tone({ freq: 528, endFreq: 310, duration: 0.07, type: 'sine', gain: 0.16, delay: 0, forceSound });
    tone({ freq: 660, endFreq: 390, duration: 0.07, type: 'sine', gain: 0.15, delay: 0.11, forceSound });
    return;
  }
  tone({ freq: 540, duration: 0.07, type: 'triangle', gain: 0.18, delay: 0, forceSound });
  tone({ freq: 680, duration: 0.08, type: 'triangle', gain: 0.18, delay: 0.09, forceSound });
}

export function playStart(packOverride = null, forceSound = false) {
  const pack = activePack(packOverride);
  if (pack === 'retro') {
    [523.25, 659.25, 783.99].forEach((f, idx) => {
      tone({ freq: f, duration: idx === 2 ? 0.16 : 0.07, type: 'square', gain: 0.14, delay: idx * 0.07, forceSound });
    });
    return;
  }
  if (pack === 'boxing') {
    ringGong(0, 0.72, 0.16, forceSound);
    ringGong(0.14, 0.85, 0.13, forceSound);
    return;
  }
  if (pack === 'zen') {
    zenBowl(261.63, 0.95, 0.18, 0, forceSound);
    return;
  }
  tone({ freq: 523.25, duration: 0.14, type: 'triangle', gain: 0.28, delay: 0, forceSound });
  tone({ freq: 783.99, duration: 0.28, type: 'sine', gain: 0.3, delay: 0.1, forceSound });
}

export function playRest(packOverride = null, forceSound = false) {
  const pack = activePack(packOverride);
  if (pack === 'retro') {
    tone({ freq: 659.25, duration: 0.08, type: 'square', gain: 0.12, delay: 0, forceSound });
    tone({ freq: 440, duration: 0.14, type: 'square', gain: 0.12, delay: 0.09, forceSound });
    return;
  }
  if (pack === 'boxing') {
    ringGong(0, 0.65, 0.14, forceSound);
    return;
  }
  if (pack === 'zen') {
    zenBowl(196, 0.85, 0.15, 0, forceSound);
    return;
  }
  tone({ freq: 587.33, duration: 0.16, type: 'sine', gain: 0.22, delay: 0, forceSound });
  tone({ freq: 440, duration: 0.28, type: 'sine', gain: 0.2, delay: 0.12, forceSound });
}

export function playSwitch(packOverride = null, forceSound = false) {
  const pack = activePack(packOverride);
  if (pack === 'retro') {
    tone({ freq: 740, duration: 0.06, type: 'square', gain: 0.13, delay: 0, forceSound });
    tone({ freq: 987.77, duration: 0.08, type: 'square', gain: 0.13, delay: 0.08, forceSound });
    return;
  }
  if (pack === 'boxing') {
    noiseBurst({ duration: 0.04, filterFreq: 1400, q: 4, gain: 0.2, delay: 0, forceSound });
    noiseBurst({ duration: 0.04, filterFreq: 1700, q: 4, gain: 0.2, delay: 0.1, forceSound });
    return;
  }
  if (pack === 'zen') {
    tone({ freq: 587.33, duration: 0.22, type: 'sine', gain: 0.16, delay: 0, forceSound });
    tone({ freq: 783.99, duration: 0.28, type: 'sine', gain: 0.14, delay: 0.11, forceSound });
    return;
  }
  tone({ freq: 698.46, duration: 0.09, type: 'triangle', gain: 0.24, delay: 0, forceSound });
  tone({ freq: 880, duration: 0.12, type: 'triangle', gain: 0.24, delay: 0.11, forceSound });
}

export function playHalfway(packOverride = null, forceSound = false) {
  const pack = activePack(packOverride);
  if (pack === 'retro') {
    tone({ freq: 880, duration: 0.07, type: 'square', gain: 0.11, delay: 0, forceSound });
    return;
  }
  if (pack === 'boxing') {
    tone({ freq: 920, endFreq: 510, duration: 0.06, type: 'triangle', gain: 0.15, forceSound });
    return;
  }
  if (pack === 'zen') {
    tone({ freq: 440, duration: 0.3, type: 'sine', gain: 0.13, delay: 0, forceSound });
    return;
  }
  tone({ freq: 740, duration: 0.14, type: 'sine', gain: 0.16, delay: 0, forceSound });
}

export function playComplete(packOverride = null, forceSound = false) {
  const pack = activePack(packOverride);
  if (pack === 'retro') {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      tone({ freq: n, duration: idx === 5 ? 0.36 : 0.09, type: 'square', gain: 0.14, delay: idx * 0.085, forceSound });
    });
    return;
  }
  if (pack === 'boxing') {
    ringGong(0, 0.45, 0.16, forceSound);
    ringGong(0.18, 0.45, 0.16, forceSound);
    ringGong(0.36, 1.0, 0.18, forceSound);
    return;
  }
  if (pack === 'zen') {
    [220, 277.18, 329.63, 440].forEach((f, idx) => {
      zenBowl(f, 1.1, 0.14, idx * 0.14, forceSound);
    });
    return;
  }
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((n, idx) => {
    tone({ freq: n, duration: idx === 3 ? 0.45 : 0.18, type: 'sine', gain: 0.24, delay: idx * 0.1, forceSound });
  });
}

export function playMetronomeBeat(accent = false) {
  const { audio } = getState();
  if (!audio.metronome) return;
  const ctx = ensureCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(accent ? 1050 : 760, now);
  osc.frequency.exponentialRampToValueAtTime(accent ? 420 : 320, now + 0.045);

  amp.gain.setValueAtTime(0.001, now);
  amp.gain.exponentialRampToValueAtTime(accent ? 0.14 : 0.08, now + 0.004);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.06);
}

function stopActiveVoiceBuffer() {
  if (activeVoiceSource) {
    try {
      activeVoiceSource.onended = null;
      activeVoiceSource.stop();
      activeVoiceSource.disconnect();
    } catch {
      // Ignore already-stopped source
    }
    activeVoiceSource = null;
  }
}

async function loadDecodedAudioBuffer(url) {
  const ctx = ensureCtx();
  if (!ctx) throw new Error('AudioContext unavailable');

  if (bufferCache.has(url)) {
    const cached = bufferCache.get(url);
    bufferCache.delete(url);
    bufferCache.set(url, cached);
    return cached;
  }

  if (pendingBufferFetches.has(url)) {
    return pendingBufferFetches.get(url);
  }

  const promise = (async () => {
    const res = await fetch(url, { cache: 'default' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (ct.includes('text/html')) throw new Error('Invalid audio MIME');
    const arrBuf = await res.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arrBuf);
    if (bufferCache.size >= MAX_BUFFER_CACHE) {
      const oldestKey = bufferCache.keys().next().value;
      if (oldestKey !== undefined) bufferCache.delete(oldestKey);
    }
    bufferCache.set(url, decoded);
    return decoded;
  })();

  pendingBufferFetches.set(url, promise);
  try {
    return await promise;
  } finally {
    pendingBufferFetches.delete(url);
  }
}

export function prefetchAudioClip(urlOrSpec) {
  const { audio } = getState();
  if (audio?.voiceMode === 'system') return;
  const url =
    typeof urlOrSpec === 'string'
      ? urlOrSpec
      : urlOrSpec?.url || (urlOrSpec?.cueId ? getVoiceCue(urlOrSpec.cueId)?.file : null);
  if (!url || bufferCache.has(url)) return;
  loadDecodedAudioBuffer(url).catch(() => {});
}

export function stopSpeech() {
  voicePlaybackToken += 1;
  if (speakTimer) {
    clearTimeout(speakTimer);
    speakTimer = null;
  }
  if (systemEndTimer) {
    clearTimeout(systemEndTimer);
    systemEndTimer = null;
  }
  stopActiveVoiceBuffer();
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}

function splitSpeechChunks(text) {
  const clean = String(text || '').trim();
  if (!clean) return [];
  if (clean.length <= 110) return [clean];
  const sentences = clean.split(/(?<=[.?!])\s+/).filter(Boolean);
  if (sentences.length <= 1) return [clean];
  const chunks = [];
  let buf = '';
  sentences.forEach((s) => {
    if (!buf) {
      buf = s;
    } else if (buf.length + 1 + s.length <= 110) {
      buf += ` ${s}`;
    } else {
      chunks.push(buf);
      buf = s;
    }
  });
  if (buf) chunks.push(buf);
  return chunks;
}

function speakSystem(text, { force = false, onEnded = null, token = null } = {}) {
  const { audio } = getState();
  if (!force && !audio.voice) return;
  const chunks = splitSpeechChunks(text);
  if (!chunks.length || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }

  const myToken = token ?? ++voicePlaybackToken;
  if (speakTimer) {
    clearTimeout(speakTimer);
    speakTimer = null;
  }
  if (systemEndTimer) {
    clearTimeout(systemEndTimer);
    systemEndTimer = null;
  }

  try {
    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // Ignore
  }

  // Defer 60ms after cancel() to avoid iOS Safari dropping the next utterance
  speakTimer = setTimeout(() => {
    if (myToken !== voicePlaybackToken) return;
    try {
      const selectedVoice = pickRussianVoice(audio.voiceName);
      ruVoice = selectedVoice;
      const isFallbackFemale =
        (audio.voiceName || 'auto') === 'auto' &&
        selectedVoice &&
        isFemaleVoiceName(selectedVoice.name) &&
        !isMaleVoiceName(selectedVoice.name);

      const speakChunkAt = (idx) => {
        if (myToken !== voicePlaybackToken) return;
        if (idx >= chunks.length) {
          onEnded?.();
          return;
        }
        const utt = new SpeechSynthesisUtterance(chunks[idx]);
        utt.lang = 'ru-RU';
        if (selectedVoice) utt.voice = selectedVoice;
        utt.rate = 1.0;
        utt.pitch = isFallbackFemale ? 0.85 : 1.0;
        utt.volume = 0.95;
        utt.onend = () => {
          if (myToken !== voicePlaybackToken) return;
          if (idx + 1 < chunks.length) {
            systemEndTimer = setTimeout(() => speakChunkAt(idx + 1), 80);
          } else {
            onEnded?.();
          }
        };
        window.speechSynthesis.speak(utt);
      };

      speakChunkAt(0);
    } catch {
      // Ignore
    }
  }, 60);
}

export async function playVoiceClip(url, fallbackText, { force = false, onEnded = null } = {}) {
  const { audio } = getState();
  if (!force && !audio.voice) return;

  voicePlaybackToken += 1;
  const myToken = voicePlaybackToken;

  if (speakTimer) {
    clearTimeout(speakTimer);
    speakTimer = null;
  }
  if (systemEndTimer) {
    clearTimeout(systemEndTimer);
    systemEndTimer = null;
  }
  stopActiveVoiceBuffer();
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }

  if (audio?.voiceMode === 'system' || !url) {
    speakSystem(fallbackText, { force, onEnded, token: myToken });
    return;
  }

  try {
    const ctx = ensureCtx();
    if (!ctx) throw new Error('AudioContext unavailable');
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    const buffer = await loadDecodedAudioBuffer(url);
    if (myToken !== voicePlaybackToken) return;
    if (!force && !getState().audio?.voice) return;

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.value = 1.0;
    source.connect(gain);
    gain.connect(ctx.destination);

    activeVoiceSource = source;
    source.onended = () => {
      if (activeVoiceSource === source) {
        activeVoiceSource = null;
      }
      try {
        source.disconnect();
        gain.disconnect();
      } catch {
        // Ignore
      }
      if (myToken === voicePlaybackToken) {
        onEnded?.();
      }
    };
    source.start(0);
  } catch {
    if (myToken !== voicePlaybackToken) return;
    if (!force && !getState().audio?.voice) return;
    speakSystem(fallbackText, { force, onEnded, token: myToken });
  }
}

export function speak(textOrSpec, options = {}) {
  if (textOrSpec && typeof textOrSpec === 'object') {
    const cue = textOrSpec.cueId ? getVoiceCue(textOrSpec.cueId) : null;
    const url = textOrSpec.url || cue?.file || null;
    const text = textOrSpec.text || cue?.text || '';
    return playVoiceClip(url, text, options);
  }
  return playVoiceClip(null, textOrSpec, options);
}

export function testAudioAndVoice() {
  unlockAudio();
  playStart(null, true);
  speak({ cueId: 'test-voice' }, { force: true });
}

export function previewSoundPack(packId) {
  unlockAudio();
  playStart(packId, true);
  setTimeout(() => {
    playWarn10(packId, true);
  }, 420);
}
