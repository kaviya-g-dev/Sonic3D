import { AudioEnvironmentMode } from '../types';

interface ActiveNodes {
  masterGain: GainNode;
  cleanup: () => void;
}

class SoundscapeEngine {
  private ctx: AudioContext | null = null;
  private activeNodes: ActiveNodes | null = null;
  private currentMode: AudioEnvironmentMode = 'studio-silence';
  private volume = 0.55;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        // Ignore resume failure if blocked by browser policy
      });
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, seconds = 4): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * seconds);
    const buffer = ctx.createBuffer(2, length, sampleRate);

    // Paul Kellet pink-noise approximation for warm, non-harsh ambient beds
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;

      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
        b6 = white * 0.115926;
        data[i] = Math.max(-1, Math.min(1, pink * 0.08));
      }
    }

    return buffer;
  }

  private tearDownActive(immediate = false) {
    if (!this.activeNodes || !this.ctx) return;
    const { masterGain, cleanup } = this.activeNodes;
    this.activeNodes = null;

    if (immediate) {
      cleanup();
      return;
    }

    const now = this.ctx.currentTime;
    try {
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(masterGain.gain.value, now);
      masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.32);
    } catch {
      // Ignore audio param timing edge cases
    }

    window.setTimeout(() => {
      cleanup();
    }, 360);
  }

  private buildRainyDay(ctx: AudioContext, masterGain: GainNode): () => void {
    const buffer = this.createNoiseBuffer(ctx, 5);

    const rainSource = ctx.createBufferSource();
    rainSource.buffer = buffer;
    rainSource.loop = true;

    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 140;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 1150;
    lowpass.Q.value = 0.65;

    // Gentle wind gust modulation on rainfall filter
    const gustLfo = ctx.createOscillator();
    gustLfo.type = 'sine';
    gustLfo.frequency.value = 0.09;
    const gustDepth = ctx.createGain();
    gustDepth.gain.value = 280;
    gustLfo.connect(gustDepth);
    gustDepth.connect(lowpass.frequency);

    const bedGain = ctx.createGain();
    bedGain.gain.value = 0.72;

    rainSource.connect(highpass);
    highpass.connect(lowpass);
    lowpass.connect(bedGain);
    bedGain.connect(masterGain);

    // Subtle droplet shimmer layer
    const shimmerSource = ctx.createBufferSource();
    shimmerSource.buffer = buffer;
    shimmerSource.loop = true;

    const shimmerFilter = ctx.createBiquadFilter();
    shimmerFilter.type = 'bandpass';
    shimmerFilter.frequency.value = 2400;
    shimmerFilter.Q.value = 1.6;

    const shimmerGain = ctx.createGain();
    shimmerGain.gain.value = 0.14;

    shimmerSource.connect(shimmerFilter);
    shimmerFilter.connect(shimmerGain);
    shimmerGain.connect(masterGain);

    rainSource.start();
    shimmerSource.start(0, 1.7);
    gustLfo.start();

    return () => {
      try {
        rainSource.stop();
        shimmerSource.stop();
        gustLfo.stop();
        rainSource.disconnect();
        shimmerSource.disconnect();
        gustLfo.disconnect();
        masterGain.disconnect();
      } catch {
        // Ignore already stopped nodes
      }
    };
  }

  private buildCoffeeShop(ctx: AudioContext, masterGain: GainNode): () => void {
    const buffer = this.createNoiseBuffer(ctx, 6);

    // Formant-filtered ambient chatter bed
    const murmurSource = ctx.createBufferSource();
    murmurSource.buffer = buffer;
    murmurSource.loop = true;

    const lowFormant = ctx.createBiquadFilter();
    lowFormant.type = 'bandpass';
    lowFormant.frequency.value = 340;
    lowFormant.Q.value = 1.1;

    const midFormant = ctx.createBiquadFilter();
    midFormant.type = 'bandpass';
    midFormant.frequency.value = 780;
    midFormant.Q.value = 1.4;

    const murmurLfo = ctx.createOscillator();
    murmurLfo.type = 'sine';
    murmurLfo.frequency.value = 0.21;
    const murmurLfoDepth = ctx.createGain();
    murmurLfoDepth.gain.value = 0.14;

    const murmurGain = ctx.createGain();
    murmurGain.gain.value = 0.48;
    murmurLfo.connect(murmurLfoDepth);
    murmurLfoDepth.connect(murmurGain.gain);

    murmurSource.connect(lowFormant);
    murmurSource.connect(midFormant);
    lowFormant.connect(murmurGain);
    midFormant.connect(murmurGain);
    murmurGain.connect(masterGain);

    // Subtle room air / espresso bar floor
    const roomSource = ctx.createBufferSource();
    roomSource.buffer = buffer;
    roomSource.loop = true;

    const roomLowpass = ctx.createBiquadFilter();
    roomLowpass.type = 'lowpass';
    roomLowpass.frequency.value = 620;

    const roomGain = ctx.createGain();
    roomGain.gain.value = 0.26;
    roomSource.connect(roomLowpass);
    roomLowpass.connect(roomGain);
    roomGain.connect(masterGain);

    // Soft acoustic lounge chord warmth (A2 + E3)
    const padOsc1 = ctx.createOscillator();
    padOsc1.type = 'sine';
    padOsc1.frequency.value = 110;
    const padOsc2 = ctx.createOscillator();
    padOsc2.type = 'sine';
    padOsc2.frequency.value = 164.81;

    const padGain = ctx.createGain();
    padGain.gain.value = 0.018;
    padOsc1.connect(padGain);
    padOsc2.connect(padGain);
    padGain.connect(masterGain);

    murmurSource.start();
    roomSource.start(0, 2.3);
    murmurLfo.start();
    padOsc1.start();
    padOsc2.start();

    // Gentle distant ceramic clink accents
    let disposed = false;
    const clinkTimer = window.setInterval(() => {
      if (disposed || ctx.state !== 'running') return;
      if (Math.random() > 0.65) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2150 + Math.random() * 950, now);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.018, now + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

      osc.connect(env);
      env.connect(masterGain);
      osc.start(now);
      osc.stop(now + 0.42);
    }, 3600);

    return () => {
      disposed = true;
      window.clearInterval(clinkTimer);
      try {
        murmurSource.stop();
        roomSource.stop();
        murmurLfo.stop();
        padOsc1.stop();
        padOsc2.stop();
        murmurSource.disconnect();
        roomSource.disconnect();
        murmurLfo.disconnect();
        padOsc1.disconnect();
        padOsc2.disconnect();
        masterGain.disconnect();
      } catch {
        // Ignore already stopped nodes
      }
    };
  }

  public setMode(mode: AudioEnvironmentMode, volume?: number) {
    if (typeof volume === 'number') {
      this.volume = Math.min(Math.max(volume, 0), 1);
    }

    if (mode === this.currentMode && (mode === 'studio-silence' || this.activeNodes)) {
      return;
    }

    this.currentMode = mode;
    this.tearDownActive();

    if (mode === 'studio-silence') {
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    const masterGain = ctx.createGain();
    const now = ctx.currentTime;
    const targetGain = Math.max(0.0001, this.volume * 0.45);
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(targetGain, now + 0.45);
    masterGain.connect(ctx.destination);

    const cleanup =
      mode === 'rainy-day'
        ? this.buildRainyDay(ctx, masterGain)
        : this.buildCoffeeShop(ctx, masterGain);

    this.activeNodes = { masterGain, cleanup };
  }

  public setVolume(volume: number) {
    this.volume = Math.min(Math.max(volume, 0), 1);
    if (!this.activeNodes || !this.ctx) return;
    const now = this.ctx.currentTime;
    const targetGain = Math.max(0.0001, this.volume * 0.45);
    try {
      this.activeNodes.masterGain.gain.cancelScheduledValues(now);
      this.activeNodes.masterGain.gain.setTargetAtTime(targetGain, now, 0.08);
    } catch {
      // Ignore timing edge cases
    }
  }

  public stopAll() {
    this.currentMode = 'studio-silence';
    this.tearDownActive(true);
    if (this.ctx && this.ctx.state !== 'closed') {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const soundscapeEngine = new SoundscapeEngine();
