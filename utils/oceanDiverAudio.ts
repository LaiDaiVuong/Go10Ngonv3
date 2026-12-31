// Procedural Web Audio API synthesizer for Thợ Lặn Đại Dương 3D (Zero external files)

class OceanDiverAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private lastBubbleMs = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(val: boolean) {
    this.muted = val;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  /** Soft tactile underwater bubble blip when scrolling depth up or down */
  public playScrollBubble(goingUp: boolean) {
    const nowMs = performance.now();
    if (nowMs - this.lastBubbleMs < 65) return;
    this.lastBubbleMs = nowMs;

    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const startFreq = goingUp ? 280 : 220;
    const endFreq = goingUp ? 470 : 155;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.065);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  /** Sparkling oceanic pentatonic chime when collecting a luminous pearl */
  public playPearlCollect(combo = 0, isGolden = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
    const base = scale[combo % scale.length] * (isGolden ? 1.25 : 1.0);
    const tones = isGolden ? [base, base * 1.25, base * 1.5] : [base, base * 1.5];

    tones.forEach((freq, i) => {
      const t = now + i * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(isGolden ? 0.14 : 0.11, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + (isGolden ? 0.34 : 0.22));
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  /** Hydro-turbine resonance sweep when passing through a Golden Boost Ring */
  public playRingBoost() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    [440, 659.25, 880, 1318.5].forEach((freq, i) => {
      const t = now + i * 0.05;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.12, t + 0.22);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.13, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  /** Muffled deep-sea metallic hull thud + sonar warning on obstacle collision */
  public playHullHit() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'sawtooth';
    thud.frequency.setValueAtTime(155, now);
    thud.frequency.exponentialRampToValueAtTime(42, now + 0.24);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, now);

    thudGain.gain.setValueAtTime(0.24, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    thud.connect(lp).connect(thudGain).connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.28);

    // Subtle metallic warning ping
    const ping = ctx.createOscillator();
    const pingGain = ctx.createGain();
    ping.type = 'sine';
    ping.frequency.setValueAtTime(320, now + 0.03);
    ping.frequency.exponentialRampToValueAtTime(190, now + 0.2);
    pingGain.gain.setValueAtTime(0.09, now + 0.03);
    pingGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    ping.connect(pingGain).connect(ctx.destination);
    ping.start(now + 0.03);
    ping.stop(now + 0.24);
  }

  /** Heavy underwater submarine hull explosion + metallic shatter rumble */
  public playSubExplosion() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Sub-bass pressure shockwave drop
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(125, now);
    sub.frequency.exponentialRampToValueAtTime(26, now + 0.58);
    subGain.gain.setValueAtTime(0.42, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
    sub.connect(subGain).connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.65);

    // 2. Filtered underwater detonation noise burst
    const len = Math.floor(ctx.sampleRate * 0.72);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, 1.8);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(980, now);
    lp.frequency.exponentialRampToValueAtTime(135, now + 0.65);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.36, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);

    noise.connect(lp).connect(nGain).connect(ctx.destination);
    noise.start(now);

    // 3. Sharp metallic hull crunch
    const crunch = ctx.createOscillator();
    const cGain = ctx.createGain();
    crunch.type = 'sawtooth';
    crunch.frequency.setValueAtTime(240, now);
    crunch.frequency.exponentialRampToValueAtTime(52, now + 0.22);
    cGain.gain.setValueAtTime(0.2, now);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    crunch.connect(cGain).connect(ctx.destination);
    crunch.start(now);
    crunch.stop(now + 0.26);
  }

  /** Massive double detonation (naval mine blast + secondary submarine shatter) */
  public playMineExplosion() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Sharp metallic mine trigger ping right before boom
    const ping = ctx.createOscillator();
    const pGain = ctx.createGain();
    ping.type = 'triangle';
    ping.frequency.setValueAtTime(880, now);
    ping.frequency.exponentialRampToValueAtTime(320, now + 0.06);
    pGain.gain.setValueAtTime(0.18, now);
    pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    ping.connect(pGain).connect(ctx.destination);
    ping.start(now);
    ping.stop(now + 0.08);

    // Primary massive naval mine deep boom
    const boom = ctx.createOscillator();
    const bGain = ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(165, now + 0.02);
    boom.frequency.exponentialRampToValueAtTime(22, now + 0.92);
    bGain.gain.setValueAtTime(0.52, now + 0.02);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.96);
    boom.connect(bGain).connect(ctx.destination);
    boom.start(now + 0.02);
    boom.stop(now + 1.0);

    // Wide underwater roar + bubbling aftermath
    const len = Math.floor(ctx.sampleRate * 1.05);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, 1.45);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1400, now + 0.02);
    lp.frequency.exponentialRampToValueAtTime(110, now + 0.98);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.46, now + 0.02);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.02);
    noise.connect(lp).connect(nGain).connect(ctx.destination);
    noise.start(now + 0.02);

    // Secondary delayed hull rupture crunch
    const sec = ctx.createOscillator();
    const sGain = ctx.createGain();
    sec.type = 'sawtooth';
    sec.frequency.setValueAtTime(195, now + 0.14);
    sec.frequency.exponentialRampToValueAtTime(36, now + 0.52);
    sGain.gain.setValueAtTime(0.24, now + 0.14);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    sec.connect(sGain).connect(ctx.destination);
    sec.start(now + 0.14);
    sec.stop(now + 0.58);
  }

  /** Radiant deep-sea sonar fanfare when clearing a stage */
  public playStageClear() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];

    notes.forEach((freq, i) => {
      const t = now + i * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i >= 4 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.15, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.52);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.55);
    });
  }
}

export const oceanDiverAudio = new OceanDiverAudioEngine();
