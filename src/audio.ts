import type { BluffType, CardCategory } from './types';

/**
 * Pure WebAudio procedural synthesizer for LIAR'S REACTOR.
 * Zero external audio files. Designed to stay crisp, tactile, and non-fatiguing.
 */
export class SoundEngine {
  public muted = false;

  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private geigerTimer: number | null = null;
  private geigerHeat = 0;
  private geigerActive = false;

  public setMuted(m: boolean): void {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(m ? 0 : 0.85, now, 0.02);
    }
    if (m) {
      this.stopGeigerLoop();
    } else if (this.geigerActive && this.geigerHeat > 0.25) {
      this.scheduleNextGeiger();
    }
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.knee.value = 18;
      compressor.ratio.value = 6;
      compressor.attack.value = 0.004;
      compressor.release.value = 0.14;

      const master = this.ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.85;
      master.connect(compressor);
      compressor.connect(this.ctx.destination);
      this.masterGain = master;

      this.noiseBuffer = this.createNoiseBuffer(this.ctx, 1.4);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        // Ignore autoplay rejection until next user gesture.
      });
    }
  }

  public playCard(category: CardCategory): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    switch (category) {
      case 'power': {
        // Heavy breaker clunk + electrical snap
        this.tone(ctx, 'triangle', 165, 58, now, 0.11, 0.26);
        this.tone(ctx, 'sine', 92, 42, now + 0.015, 0.12, 0.16);
        this.noiseBurst(ctx, 'bandpass', 1800, 1.8, now, 0.045, 0.16);
        break;
      }
      case 'math': {
        // Crisp CRT relay double-ping
        this.tone(ctx, 'square', 520, 520, now, 0.045, 0.065);
        this.tone(ctx, 'triangle', 780, 1040, now + 0.038, 0.085, 0.11);
        break;
      }
      case 'intel': {
        // Wiretap sonar chirp
        this.tone(ctx, 'sine', 1120, 1680, now, 0.09, 0.11);
        this.tone(ctx, 'sine', 1560, 1480, now + 0.085, 0.075, 0.055);
        break;
      }
      case 'sabotage': {
        // Gritty metallic latch scrape
        this.tone(ctx, 'sawtooth', 260, 118, now, 0.13, 0.09);
        this.noiseBurst(ctx, 'highpass', 2200, 0.9, now, 0.07, 0.12);
        this.tone(ctx, 'square', 140, 88, now + 0.04, 0.08, 0.05);
        break;
      }
      case 'cult': {
        // Deep resonant ritual pulse
        this.tone(ctx, 'sawtooth', 110, 82, now, 0.22, 0.12);
        this.tone(ctx, 'sine', 220, 164, now + 0.03, 0.2, 0.14);
        break;
      }
      case 'curse': {
        // Corroded static buzz
        this.tone(ctx, 'sawtooth', 95, 64, now, 0.18, 0.11);
        this.noiseBurst(ctx, 'bandpass', 900, 3.0, now, 0.14, 0.14);
        break;
      }
    }
  }

  public playMultiplier(mult: number): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Balatro-inspired escalating bright chime scale
    const steps = Math.min(8, Math.max(0, Math.round(Math.log2(Math.max(1, mult)) * 2)));
    const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19]; // Bright major pentatonic climb
    const baseHz = 523.25; // C5
    const semitones = scale[steps] ?? 19;
    const pitch = baseHz * Math.pow(2, semitones / 12);

    const taps = mult >= 4 ? 3 : mult >= 2 ? 2 : 1;
    for (let i = 0; i < taps; i++) {
      const t = now + i * 0.058;
      const p = pitch * Math.pow(2, (i * 2) / 12);
      this.tone(ctx, 'triangle', p, p * 1.006, t, 0.22, 0.14);
      this.tone(ctx, 'sine', p * 1.5, p * 1.5, t, 0.16, 0.06);
    }
  }

  public playVent(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Valve click
    this.tone(ctx, 'triangle', 320, 130, now, 0.05, 0.12);

    // Pressurized steam hiss with sweeping bandpass
    if (this.noiseBuffer && this.masterGain) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 1.4;
      filter.frequency.setValueAtTime(2600, now);
      filter.frequency.exponentialRampToValueAtTime(620, now + 0.52);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.56);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      src.start(now);
      src.stop(now + 0.58);
    }
  }

  public playBluff(type: BluffType): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    switch (type) {
      case 'none':
        this.tone(ctx, 'sine', 280, 240, now, 0.06, 0.06);
        break;
      case 'safe':
        this.tone(ctx, 'sine', 330, 330, now, 0.1, 0.1);
        this.tone(ctx, 'sine', 440, 440, now + 0.08, 0.14, 0.09);
        break;
      case 'critical':
        // Amber warning double-beep
        this.tone(ctx, 'sawtooth', 620, 580, now, 0.09, 0.065);
        this.tone(ctx, 'sawtooth', 660, 610, now + 0.12, 0.11, 0.075);
        break;
      case 'accuse':
        // Sharp gavel/klaxon sting
        this.tone(ctx, 'sawtooth', 420, 145, now, 0.18, 0.1);
        this.noiseBurst(ctx, 'bandpass', 1100, 2.2, now, 0.06, 0.16);
        break;
    }
  }

  public playGaslight(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Cutting, wry lie-detector alert sting (tritone bite)
    this.tone(ctx, 'sawtooth', 587.33, 415.3, now, 0.11, 0.085);
    this.tone(ctx, 'square', 415.3, 622.25, now + 0.09, 0.11, 0.065);
    this.tone(ctx, 'triangle', 311.13, 207.65, now + 0.18, 0.24, 0.12);
    this.noiseBurst(ctx, 'highpass', 3000, 1.0, now, 0.035, 0.07);
  }

  public playExplosion(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Sub-bass shockwave punch
    this.tone(ctx, 'sine', 115, 24, now, 0.95, 0.45);
    this.tone(ctx, 'triangle', 74, 28, now, 0.72, 0.26);

    // Filtered noise roar
    if (this.noiseBuffer && this.masterGain) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1750, now);
      filter.frequency.exponentialRampToValueAtTime(95, now + 0.95);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.42, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.05);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      src.start(now);
      src.stop(now + 1.1);
    }

    // Crisp shrapnel crack
    this.noiseBurst(ctx, 'highpass', 2400, 0.8, now, 0.09, 0.2);
  }

  public playRelic(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Warm phosphor-tube chord arpeggio (Cmaj9)
    const notes = [261.63, 329.63, 392.0, 493.88, 587.33];
    notes.forEach((hz, idx) => {
      const t = now + idx * 0.068;
      this.tone(ctx, 'triangle', hz, hz, t, 0.46, 0.11);
      this.tone(ctx, 'sine', hz * 2, hz * 2, t, 0.34, 0.035);
    });
  }

  public playVictory(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    const fanfare = [
      { hz: 261.63, t: 0.0, d: 0.22 },
      { hz: 392.0, t: 0.12, d: 0.22 },
      { hz: 523.25, t: 0.24, d: 0.24 },
      { hz: 659.25, t: 0.38, d: 0.42 },
      { hz: 783.99, t: 0.52, d: 0.68 },
    ];
    for (const n of fanfare) {
      this.tone(ctx, 'triangle', n.hz, n.hz, now + n.t, n.d, 0.14);
      this.tone(ctx, 'sine', n.hz * 0.5, n.hz * 0.5, now + n.t, n.d * 0.9, 0.08);
    }
  }

  public updateGeiger(heatRatio: number, active: boolean): void {
    this.geigerHeat = Math.max(0, Math.min(1.4, heatRatio));
    this.geigerActive = active;

    if (!active || this.muted || this.geigerHeat <= 0.25) {
      this.stopGeigerLoop();
      return;
    }

    if (this.geigerTimer === null) {
      this.scheduleNextGeiger();
    }
  }

  private scheduleNextGeiger(): void {
    this.stopGeigerLoop();
    if (!this.geigerActive || this.muted || this.geigerHeat <= 0.25) return;

    const normalized = Math.min(1, (this.geigerHeat - 0.25) / 0.85);
    // Smooth curve from calm ~860ms down to tense ~85ms at redline
    const baseMs = 860 - Math.pow(normalized, 0.72) * 775;
    const jitter = 0.45 + Math.random() * 1.1;
    const delay = Math.max(58, Math.round(baseMs * jitter));

    this.geigerTimer = window.setTimeout(() => {
      this.geigerTimer = null;
      this.emitGeigerClick(normalized);
      this.scheduleNextGeiger();
    }, delay);
  }

  private stopGeigerLoop(): void {
    if (this.geigerTimer !== null) {
      window.clearTimeout(this.geigerTimer);
      this.geigerTimer = null;
    }
  }

  private emitGeigerClick(intensity: number): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = 0.025 + intensity * 0.055;
    const freq = 3400 + Math.random() * 1900;
    this.noiseBurst(ctx, 'highpass', freq, 1.5, now, 0.004, vol);
  }

  private ready(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx || !this.masterGain) {
      this.unlock();
    }
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') {
      return null;
    }
    return this.ctx;
  }

  private tone(
    ctx: AudioContext,
    type: OscillatorType,
    startHz: number,
    endHz: number,
    startTime: number,
    duration: number,
    peakGain: number
  ): void {
    if (!this.masterGain) return;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(startHz, startTime);
    if (endHz !== startHz) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endHz), startTime + duration);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.012, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private noiseBurst(
    ctx: AudioContext,
    filterType: BiquadFilterType,
    freq: number,
    q: number,
    startTime: number,
    duration: number,
    peakGain: number
  ): void {
    if (!this.noiseBuffer || !this.masterGain) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, startTime);
    filter.Q.value = q;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(peakGain, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    src.start(startTime);
    src.stop(startTime + duration + 0.01);
  }

  private createNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }
}
