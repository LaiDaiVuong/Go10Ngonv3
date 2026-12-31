// Procedural Web Audio synthesizer for 3D Crossbow Click Speed game.
// Zero external audio assets — all mechanical bowstring, arrow whoosh, wood impact, and bullseye chimes are synthesized in real time.

class CrossbowAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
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

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.6);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  /** Crisp mechanical trigger release + taut bowstring twang + high-velocity bolt air whoosh */
  public playShot() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Metallic trigger latch click
    const latchOsc = ctx.createOscillator();
    const latchGain = ctx.createGain();
    latchOsc.type = 'triangle';
    latchOsc.frequency.setValueAtTime(1650, now);
    latchOsc.frequency.exponentialRampToValueAtTime(420, now + 0.025);
    latchGain.gain.setValueAtTime(0.16, now);
    latchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
    latchOsc.connect(latchGain).connect(ctx.destination);
    latchOsc.start(now);
    latchOsc.stop(now + 0.03);

    // 2. Taut bowstring twang (damped low-mid sawtooth + bandpass)
    const twangOsc = ctx.createOscillator();
    const twangFilter = ctx.createBiquadFilter();
    const twangGain = ctx.createGain();
    twangOsc.type = 'sawtooth';
    twangOsc.frequency.setValueAtTime(215, now);
    twangOsc.frequency.exponentialRampToValueAtTime(118, now + 0.14);
    twangFilter.type = 'bandpass';
    twangFilter.frequency.setValueAtTime(620, now);
    twangFilter.Q.value = 2.4;
    twangGain.gain.setValueAtTime(0.24, now);
    twangGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    twangOsc.connect(twangFilter).connect(twangGain).connect(ctx.destination);
    twangOsc.start(now);
    twangOsc.stop(now + 0.16);

    // 3. Bolt air-slice whoosh
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(680, now + 0.12);
    filter.Q.value = 1.6;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.2, now + 0.015);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    noise.connect(filter).connect(nGain).connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.14);
  }

  /** Heavy wooden/straw THWACK + optional escalating golden chime on bullseye or high combo */
  public playTargetHit(tier: 'bullseye' | 'inner' | 'mid' | 'outer', combo: number, isGolden: boolean) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Punchy timber/straw arrow thud
    const thudOsc = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thudOsc.type = 'sine';
    const baseFreq = tier === 'bullseye' ? 195 : 165;
    thudOsc.frequency.setValueAtTime(baseFreq, now);
    thudOsc.frequency.exponentialRampToValueAtTime(52, now + 0.085);
    thudGain.gain.setValueAtTime(0.32, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    thudOsc.connect(thudGain).connect(ctx.destination);
    thudOsc.start(now);
    thudOsc.stop(now + 0.1);

    // 2. Crisp impact crack noise
    const crack = ctx.createBufferSource();
    crack.buffer = this.getNoiseBuffer(ctx);
    const cFilter = ctx.createBiquadFilter();
    cFilter.type = 'highpass';
    cFilter.frequency.setValueAtTime(950, now);
    const cGain = ctx.createGain();
    cGain.gain.setValueAtTime(0.18, now);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    crack.connect(cFilter).connect(cGain).connect(ctx.destination);
    crack.start(now);
    crack.stop(now + 0.06);

    // 3. Harmonic precision feedback chime (higher & richer for Bullseye / Golden / Combo)
    const semitoneBoost = Math.min(combo, 12);
    const pitchMult = Math.pow(2, semitoneBoost / 24);

    if (tier === 'bullseye' || isGolden) {
      const notes = isGolden ? [659.25, 880, 1318.5] : [587.33, 880, 1174.66];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = idx === 2 ? 'sine' : 'triangle';
        const t0 = now + idx * 0.028;
        osc.frequency.setValueAtTime(freq * pitchMult, t0);
        g.gain.setValueAtTime(0.001, t0);
        g.gain.linearRampToValueAtTime(idx === 0 ? 0.16 : 0.12, t0 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.28);
        osc.connect(g).connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.3);
      });
    } else if (tier === 'inner') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25 * pitchMult, now);
      g.gain.setValueAtTime(0.12, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
    } else {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(392 * pitchMult, now);
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.11);
    }
  }

  /** Soft dull ground/wood thud when clicking off-target */
  public playMiss() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.09);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  /** Subtle mechanical wooden hinge pop when a new target flips upright */
  public playTargetPop() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.05);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  /** Urgent countdown tick during final 5 seconds */
  public playCountdownTick(finalSecond = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(finalSecond ? 1046.5 : 784, now);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  /** Crisp shimmering soap-bubble POP with pitch rising smoothly by combo streak */
  public playBubblePop(combo: number, isGolden: boolean) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const semitoneBoost = Math.min(combo, 14);
    const pitchMult = Math.pow(2, semitoneBoost / 22);

    // 1. Classic rapid upward bubble-bloop pop
    const popOsc = ctx.createOscillator();
    const popGain = ctx.createGain();
    popOsc.type = 'sine';
    popOsc.frequency.setValueAtTime(340 * pitchMult, now);
    popOsc.frequency.exponentialRampToValueAtTime(1180 * pitchMult, now + 0.055);
    popGain.gain.setValueAtTime(0.001, now);
    popGain.gain.linearRampToValueAtTime(0.28, now + 0.008);
    popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    popOsc.connect(popGain).connect(ctx.destination);
    popOsc.start(now);
    popOsc.stop(now + 0.08);

    // 2. Tiny sparkling air-snap burst
    const snap = ctx.createBufferSource();
    snap.buffer = this.getNoiseBuffer(ctx);
    const sFilter = ctx.createBiquadFilter();
    sFilter.type = 'highpass';
    sFilter.frequency.setValueAtTime(2600, now);
    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(0.14, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    snap.connect(sFilter).connect(sGain).connect(ctx.destination);
    snap.start(now);
    snap.stop(now + 0.04);

    // 3. Golden bubble extra harmonic sparkle arpeggio
    if (isGolden) {
      [783.99, 1046.5, 1567.98].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        const t0 = now + idx * 0.03;
        osc.frequency.setValueAtTime(freq, t0);
        g.gain.setValueAtTime(0.001, t0);
        g.gain.linearRampToValueAtTime(0.14, t0 + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.24);
        osc.connect(g).connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.26);
      });
    }
  }

  /** Clean brassy finish fanfare */
  public playFinish() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t0 = now + i * 0.085;
      osc.frequency.setValueAtTime(f, t0);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.16, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.36);
      osc.connect(g).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.38);
    });
  }
}

export const crossbowAudio = new CrossbowAudioEngine();
