let audioContext: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;

  if (!AudioCtx) return null;

  if (!audioContext) {
    audioContext = new AudioCtx();
  }

  if (audioContext.state === "suspended") {
    void audioContext.resume();
  }

  return audioContext;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }

  const length = Math.floor(ctx.sampleRate * 0.65);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  noiseBuffer = buffer;
  return buffer;
}

/**
 * Safely routes a node through StereoPannerNode when supported by the browser.
 */
function connectWithPan(
  ctx: AudioContext,
  source: AudioNode,
  pan: number,
): StereoPannerNode | null {
  const clampedPan = Math.max(-1, Math.min(1, pan));
  if (typeof ctx.createStereoPanner === "function") {
    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(clampedPan, ctx.currentTime);
    source.connect(panner);
    panner.connect(ctx.destination);
    return panner;
  }
  source.connect(ctx.destination);
  return null;
}

/**
 * Graceful micro-haptics on supported mobile devices.
 */
export function triggerHaptic(pattern: number | number[]): void {
  if (typeof navigator === "undefined") return;
  if (typeof navigator.vibrate !== "function") return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // Ignore blocked/unsupported vibration API
  }
}

export function unlockAudio(enabled: boolean): void {
  if (!enabled) return;
  getAudioContext();
}

/**
 * Crisp tactile mechanical button/toggle click foley.
 */
export function playMechanicalClick(enabled = true): void {
  triggerHaptic(6);
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(3200 + Math.random() * 450, now);
  filter.Q.setValueAtTime(3.2, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.055, now + 0.0015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start(now, Math.random() * 0.25, 0.02);
}

export function playPrintTick(stepIndex = 0, enabled = true): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);

  const highpass = ctx.createBiquadFilter();
  highpass.type = "bandpass";
  highpass.frequency.setValueAtTime(
    2400 + (stepIndex % 4) * 210 + Math.random() * 140,
    now,
  );
  highpass.Q.setValueAtTime(2.6, now);

  const clickGain = ctx.createGain();
  clickGain.gain.setValueAtTime(0.0001, now);
  clickGain.gain.exponentialRampToValueAtTime(0.085, now + 0.002);
  clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);

  noise.connect(highpass);
  highpass.connect(clickGain);
  clickGain.connect(ctx.destination);

  noise.start(now, Math.random() * 0.25, 0.03);

  const osc = ctx.createOscillator();
  osc.type = "triangle";
  const baseFreq = stepIndex % 2 === 0 ? 185 : 212;
  osc.frequency.setValueAtTime(baseFreq + Math.random() * 16, now);
  osc.frequency.exponentialRampToValueAtTime(92, now + 0.03);

  const motorGain = ctx.createGain();
  motorGain.gain.setValueAtTime(0.0001, now);
  motorGain.gain.exponentialRampToValueAtTime(0.048, now + 0.003);
  motorGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.034);

  osc.connect(motorGain);
  motorGain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.04);
}

export function playPrinterReady(enabled = true): void {
  triggerHaptic([12, 35, 16]);
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(960, now);
  osc.frequency.setValueAtTime(1180, now + 0.055);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.024, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.16);
}

/**
 * Stereo-panned micro-rip tick emitted as perforation split advances across the cutter teeth.
 * Drag speed subtly scales both filter pitch and gain.
 */
export function playTearTick(
  progress: number,
  enabled = true,
  pan = 0,
  speed = 0.5,
): void {
  triggerHaptic(5);
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const speedNorm = Math.max(0.1, Math.min(1, speed));

  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(
    1750 + progress * 2100 + speedNorm * 950 + Math.random() * 200,
    now,
  );
  filter.Q.setValueAtTime(1.65, now);

  const gain = ctx.createGain();
  const peak = (0.055 + progress * 0.04) * (0.75 + speedNorm * 0.55);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peak, now + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);

  noise.connect(filter);
  filter.connect(gain);
  connectWithPan(ctx, gain, pan);

  noise.start(now, Math.random() * 0.35, 0.046);
}

/**
 * Full stereo-swept thermal paper tear burst across the cutter width.
 */
export function playPaperTear(
  enabled = true,
  direction: "left" | "right" | "center" = "center",
  speed = 0.5,
): void {
  triggerHaptic([14, 18, 22]);
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const speedNorm = Math.max(0.15, Math.min(1, speed));
  const duration = 0.38 - speedNorm * 0.12;
  const pitchBoost = 0.85 + speedNorm * 0.38;

  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);

  const bandpass = ctx.createBiquadFilter();
  bandpass.type = "bandpass";
  bandpass.frequency.setValueAtTime(1550 * pitchBoost, now);
  bandpass.frequency.exponentialRampToValueAtTime(4100 * pitchBoost, now + duration * 0.34);
  bandpass.frequency.exponentialRampToValueAtTime(2800 * pitchBoost, now + duration * 0.68);
  bandpass.frequency.exponentialRampToValueAtTime(1650 * pitchBoost, now + duration);
  bandpass.Q.setValueAtTime(1.15, now);

  const highShelf = ctx.createBiquadFilter();
  highShelf.type = "highpass";
  highShelf.frequency.setValueAtTime(750, now);

  const env = ctx.createGain();
  const volScale = 0.82 + speedNorm * 0.35;
  env.gain.setValueAtTime(0.0001, now);
  env.gain.linearRampToValueAtTime(0.22 * volScale, now + 0.02);
  env.gain.linearRampToValueAtTime(0.13 * volScale, now + duration * 0.24);
  env.gain.linearRampToValueAtTime(0.27 * volScale, now + duration * 0.42);
  env.gain.linearRampToValueAtTime(0.15 * volScale, now + duration * 0.58);
  env.gain.linearRampToValueAtTime(0.31 * volScale, now + duration * 0.74);
  env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  noise.connect(bandpass);
  bandpass.connect(highShelf);
  highShelf.connect(env);

  const startPan =
    direction === "right" ? -0.75 : direction === "left" ? 0.75 : -0.3;
  const endPan =
    direction === "right" ? 0.75 : direction === "left" ? -0.75 : 0.3;

  const panner = connectWithPan(ctx, env, startPan);
  if (panner) {
    panner.pan.linearRampToValueAtTime(endPan, now + duration);
  }

  noise.start(now, 0, duration + 0.02);

  // Crisp final snap transient
  const snap = ctx.createBufferSource();
  snap.buffer = getNoiseBuffer(ctx);

  const snapFilter = ctx.createBiquadFilter();
  snapFilter.type = "highpass";
  snapFilter.frequency.setValueAtTime(2600 * pitchBoost, now + duration * 0.65);

  const snapGain = ctx.createGain();
  snapGain.gain.setValueAtTime(0.0001, now + duration * 0.62);
  snapGain.gain.exponentialRampToValueAtTime(0.16 * volScale, now + duration * 0.72);
  snapGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.92);

  snap.connect(snapFilter);
  snapFilter.connect(snapGain);
  connectWithPan(ctx, snapGain, endPan);
  snap.start(now + duration * 0.62, 0.15, 0.12);
}

/**
 * Soft muffled paper thud when a fluttered ticket lands on the desk stack.
 */
export function playDeskThud(enabled = true): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(108, now);
  osc.frequency.exponentialRampToValueAtTime(46, now + 0.085);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.048, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.11);
}

/**
 * Delicate dry paper rustle when grabbing and moving a ticket on the desk.
 */
export function playPaperRustle(enabled = true): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(1600 + Math.random() * 500, now);
  filter.frequency.linearRampToValueAtTime(2400, now + 0.08);
  filter.Q.setValueAtTime(0.95, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.052, now + 0.014);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start(now, Math.random() * 0.25, 0.11);
}

/**
 * Meaty wooden rubber-stamp thump + crisp ink kiss.
 */
export function playStampThump(enabled = true): void {
  triggerHaptic([18, 12, 8]);
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // Low desk body thump
  const body = ctx.createOscillator();
  body.type = "triangle";
  body.frequency.setValueAtTime(145, now);
  body.frequency.exponentialRampToValueAtTime(48, now + 0.095);

  const bodyGain = ctx.createGain();
  bodyGain.gain.setValueAtTime(0.0001, now);
  bodyGain.gain.exponentialRampToValueAtTime(0.22, now + 0.004);
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.115);

  body.connect(bodyGain);
  bodyGain.connect(ctx.destination);
  body.start(now);
  body.stop(now + 0.13);

  // Crisp rubber ink pad slap
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(980, now);
  filter.Q.setValueAtTime(1.1, now);

  const slapGain = ctx.createGain();
  slapGain.gain.setValueAtTime(0.0001, now);
  slapGain.gain.exponentialRampToValueAtTime(0.11, now + 0.003);
  slapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

  noise.connect(filter);
  filter.connect(slapGain);
  slapGain.connect(ctx.destination);
  noise.start(now, Math.random() * 0.2, 0.055);
}

export function playPowerSwitch(on: boolean, enabled = true): void {
  triggerHaptic(on ? [10, 20, 8] : 10);
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = "square";
  osc.frequency.setValueAtTime(on ? 150 : 120, now);
  osc.frequency.exponentialRampToValueAtTime(on ? 72 : 54, now + 0.032);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.055, now + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.042);

  if (on) {
    const chirp = ctx.createOscillator();
    chirp.type = "sine";
    chirp.frequency.setValueAtTime(640, now + 0.08);
    chirp.frequency.exponentialRampToValueAtTime(980, now + 0.16);

    const chirpGain = ctx.createGain();
    chirpGain.gain.setValueAtTime(0.0001, now + 0.08);
    chirpGain.gain.exponentialRampToValueAtTime(0.022, now + 0.095);
    chirpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);

    chirp.connect(chirpGain);
    chirpGain.connect(ctx.destination);
    chirp.start(now + 0.08);
    chirp.stop(now + 0.22);
  }
}

export function playFeedWhir(enabled = true): void {
  triggerHaptic([6, 20, 6]);
  if (!enabled) return;
  playPrintTick(0, true);
  window.setTimeout(() => playPrintTick(2, enabled), 52);
}

export function playReloadRoll(enabled = true): void {
  triggerHaptic([12, 24, 16]);
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(140, now);
  osc.frequency.exponentialRampToValueAtTime(68, now + 0.065);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.085, now + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.095);

  const latch = ctx.createOscillator();
  latch.type = "sine";
  latch.frequency.setValueAtTime(520, now + 0.11);
  latch.frequency.exponentialRampToValueAtTime(780, now + 0.145);

  const latchGain = ctx.createGain();
  latchGain.gain.setValueAtTime(0.0001, now + 0.11);
  latchGain.gain.exponentialRampToValueAtTime(0.032, now + 0.116);
  latchGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.165);

  latch.connect(latchGain);
  latchGain.connect(ctx.destination);
  latch.start(now + 0.11);
  latch.stop(now + 0.175);
}

export function playPaperCrumple(enabled = true): void {
  triggerHaptic([10, 14, 10, 14, 18]);
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const bursts = [
    { delay: 0, freq: 1850, dur: 0.075, peak: 0.15 },
    { delay: 0.055, freq: 2700, dur: 0.085, peak: 0.18 },
    { delay: 0.125, freq: 1450, dur: 0.11, peak: 0.12 },
  ];

  for (const b of bursts) {
    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(b.freq, now + b.delay);
    filter.Q.setValueAtTime(1.5, now + b.delay);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now + b.delay);
    gain.gain.exponentialRampToValueAtTime(b.peak, now + b.delay + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + b.delay + b.dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now + b.delay, Math.random() * 0.2, b.dur + 0.02);
  }
}
