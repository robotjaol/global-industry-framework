/**
 * Procedural archival sound effects synthesized via Web Audio API.
 * Zero external audio files — works offline inside sandboxed iframes.
 */

const STORAGE_SOUND_KEY = 'kapital_id_sound_enabled_v1';

let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;

export function isSoundEnabled(): boolean {
  try {
    const val = window.localStorage.getItem(STORAGE_SOUND_KEY);
    return val === null ? true : val === '1';
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(STORAGE_SOUND_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!isSoundEnabled()) return null;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtx) {
      audioCtx = new AudioCtx();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 1.2);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // Subtle pink-ish noise for realistic dry paper fiber texture
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.950 * b2 + white * 0.048;
    data[i] = (b0 + b1 + b2 + white * 0.18) * 1.3;
  }
  noiseBuffer = buffer;
  return buffer;
}

/** Realistic sliding archival paper / opening dossier folder sound */
export function playPaperOpen(): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  // Main paper sheet slide
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(680, now);
  filter.frequency.exponentialRampToValueAtTime(1950, now + 0.14);
  filter.frequency.exponentialRampToValueAtTime(1100, now + 0.36);
  filter.Q.setValueAtTime(1.15, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.18, now + 0.055);
  gain.gain.exponentialRampToValueAtTime(0.09, now + 0.16);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now, Math.random() * 0.25, 0.42);

  // Crisp secondary crease snap
  const snap = ctx.createBufferSource();
  snap.buffer = getNoiseBuffer(ctx);
  const snapFilter = ctx.createBiquadFilter();
  snapFilter.type = 'highpass';
  snapFilter.frequency.setValueAtTime(2200, now + 0.09);

  const snapGain = ctx.createGain();
  snapGain.gain.setValueAtTime(0.0001, now + 0.09);
  snapGain.gain.exponentialRampToValueAtTime(0.075, now + 0.11);
  snapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);

  snap.connect(snapFilter);
  snapFilter.connect(snapGain);
  snapGain.connect(ctx.destination);
  snap.start(now + 0.09, Math.random() * 0.4, 0.1);
}

/** Soft reverse paper fold sound when closing a dossier */
export function playPaperClose(): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1700, now);
  filter.frequency.exponentialRampToValueAtTime(520, now + 0.24);
  filter.Q.setValueAtTime(1.3, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.13, now + 0.035);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now, Math.random() * 0.3, 0.28);
}

/** Quick subtle page turn flick for switching dossier tabs (History / Evidence / News / Risk) */
export function playPageTurn(): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1400, now);
  filter.frequency.exponentialRampToValueAtTime(2800, now + 0.07);
  filter.Q.setValueAtTime(1.6, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.09, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now, Math.random() * 0.5, 0.12);
}

/** Soft low mechanical tick when clicking a graph node or case file */
export function playNodeClick(): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(340, now);
  osc.frequency.exponentialRampToValueAtTime(140, now + 0.045);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.055, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.06);
}

/** Subtle crisp archival rubber-stamp press for evidence verification or layout switch */
export function playStampThud(): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(165, now);
  osc.frequency.exponentialRampToValueAtTime(62, now + 0.08);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.11, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.1);
}
