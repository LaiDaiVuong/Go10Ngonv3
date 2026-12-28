// Procedural Web Audio API synthesizer for HyperWarp 3D Typing
// 100% zero-dependency synthesized sci-fi sound effects

class HyperWarpAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted: boolean = false;

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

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

    if (!this.noiseBuffer && this.ctx) {
      const sampleRate = this.ctx.sampleRate;
      const length = Math.floor(sampleRate * 1.8);
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }

    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  public playLaser(combo = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const pitchBoost = Math.min(combo * 14, 280);

    // Primary plasma zap
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(920 + pitchBoost, now);
    osc.frequency.exponentialRampToValueAtTime(190 + pitchBoost * 0.25, now + 0.085);

    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3400, now);
    filter.frequency.exponentialRampToValueAtTime(600, now + 0.09);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.095);

    // Crisp mechanical key transient
    const clickOsc = ctx.createOscillator();
    const clickGain = ctx.createGain();
    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(1750 + pitchBoost, now);
    clickOsc.frequency.exponentialRampToValueAtTime(620, now + 0.025);
    clickGain.gain.setValueAtTime(0.06, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);

    clickOsc.connect(clickGain);
    clickGain.connect(ctx.destination);
    clickOsc.start(now);
    clickOsc.stop(now + 0.03);
  }

  public playLockOn() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    [880, 1320].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.035;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.045, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.055);
    });
  }

  public playError() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(155, now);
    osc.frequency.linearRampToValueAtTime(102, now + 0.09);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.105);
  }

  public playExplosion(intensity: 'small' | 'medium' | 'boss' = 'medium') {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const duration = intensity === 'boss' ? 1.05 : intensity === 'medium' ? 0.42 : 0.25;
    const vol = intensity === 'boss' ? 0.26 : intensity === 'medium' ? 0.16 : 0.11;

    // Noise burst layer
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.setValueAtTime(intensity === 'boss' ? 1800 : 1400, now);
    noiseFilter.frequency.exponentialRampToValueAtTime(110, now + duration);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(vol, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + duration + 0.02);

    // Sub-bass punch layer
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(intensity === 'boss' ? 150 : 120, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + duration * 0.85);

    subGain.gain.setValueAtTime(vol * 1.25, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + duration * 0.9);

    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + duration);
  }

  public playArmorBreak() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Metallic crunch + harmonic ring
    [520, 790, 1180].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.45, now + 0.24);
      gain.gain.setValueAtTime(0.075, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.26);
    });
    this.playExplosion('small');
  }

  public playBossAlert() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.34;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(340, t);
      osc.frequency.linearRampToValueAtTime(560, t + 0.16);
      osc.frequency.linearRampToValueAtTime(310, t + 0.29);

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(680, t);
      filter.Q.setValueAtTime(2.5, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.31);
    }
  }

  public playMissileLaunch(side: -1 | 1 = -1) {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const pitchShift = side < 0 ? 0 : 95;

    // Single rocket exhaust ignition whoosh
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1650 + pitchShift, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.32);
    filter.Q.setValueAtTime(1.8, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.14, now + 0.025);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.36);

    // High-tech single missile launch chirp
    const osc = ctx.createOscillator();
    const oGain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(470 + pitchShift, now);
    osc.frequency.exponentialRampToValueAtTime(1180 + pitchShift, now + 0.13);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.3);

    oGain.gain.setValueAtTime(0.075, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.31);

    osc.connect(oGain);
    oGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  public playOverdriveUp(tier: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const baseFreqs =
      tier === 1
        ? [523.25, 659.25, 783.99]
        : tier === 2
        ? [587.33, 739.99, 880, 1174.66]
        : [659.25, 830.61, 987.77, 1318.51, 1567.98];

    baseFreqs.forEach((freq, i) => {
      const t = now + i * 0.048;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.28);
    });
  }

  public playNovaEMP() {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const detonateAt = now + 0.42;
    const aftershockAt = now + 0.66;

    // 1. Phase 1a (0 -> 0.24s): Singularity bomb launch thrust whoosh
    const launchOsc = ctx.createOscillator();
    const launchGain = ctx.createGain();
    launchOsc.type = 'sawtooth';
    launchOsc.frequency.setValueAtTime(520, now);
    launchOsc.frequency.exponentialRampToValueAtTime(160, now + 0.22);
    launchGain.gain.setValueAtTime(0.14, now);
    launchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    launchOsc.connect(launchGain);
    launchGain.connect(ctx.destination);
    launchOsc.start(now);
    launchOsc.stop(now + 0.25);

    // 2. Phase 1b (0.14 -> 0.39s): Rising singularity implosion whine + 30ms seismic silence before BOOM
    const chargeOsc = ctx.createOscillator();
    const chargeSub = ctx.createOscillator();
    const chargeGain = ctx.createGain();
    const chargeFilter = ctx.createBiquadFilter();

    chargeOsc.type = 'sawtooth';
    chargeOsc.frequency.setValueAtTime(150, now + 0.1);
    chargeOsc.frequency.exponentialRampToValueAtTime(1480, detonateAt - 0.03);

    chargeSub.type = 'triangle';
    chargeSub.frequency.setValueAtTime(75, now + 0.1);
    chargeSub.frequency.exponentialRampToValueAtTime(740, detonateAt - 0.03);

    chargeFilter.type = 'bandpass';
    chargeFilter.frequency.setValueAtTime(340, now + 0.1);
    chargeFilter.frequency.exponentialRampToValueAtTime(3200, detonateAt - 0.03);
    chargeFilter.Q.setValueAtTime(3.6, now + 0.1);

    chargeGain.gain.setValueAtTime(0.001, now + 0.1);
    chargeGain.gain.exponentialRampToValueAtTime(0.25, detonateAt - 0.04);
    chargeGain.gain.exponentialRampToValueAtTime(0.001, detonateAt - 0.015);

    chargeOsc.connect(chargeFilter);
    chargeSub.connect(chargeFilter);
    chargeFilter.connect(chargeGain);
    chargeGain.connect(ctx.destination);

    chargeOsc.start(now + 0.1);
    chargeSub.start(now + 0.1);
    chargeOsc.stop(detonateAt);
    chargeSub.stop(detonateAt);

    // 3. Phase 2 (0.42s): COLOSSAL SEISMIC SUB-BASS DROP
    const subDrop = ctx.createOscillator();
    const subGain = ctx.createGain();
    subDrop.type = 'sine';
    subDrop.frequency.setValueAtTime(195, detonateAt);
    subDrop.frequency.exponentialRampToValueAtTime(24, detonateAt + 1.55);

    subGain.gain.setValueAtTime(0.001, detonateAt - 0.008);
    subGain.gain.linearRampToValueAtTime(0.42, detonateAt + 0.014);
    subGain.gain.exponentialRampToValueAtTime(0.001, detonateAt + 1.65);

    subDrop.connect(subGain);
    subGain.connect(ctx.destination);
    subDrop.start(detonateAt - 0.008);
    subDrop.stop(detonateAt + 1.68);

    // Gritty plasma core blast punch
    const punchOsc = ctx.createOscillator();
    const punchFilter = ctx.createBiquadFilter();
    const punchGain = ctx.createGain();
    punchOsc.type = 'sawtooth';
    punchOsc.frequency.setValueAtTime(260, detonateAt);
    punchOsc.frequency.exponentialRampToValueAtTime(32, detonateAt + 0.95);

    punchFilter.type = 'lowpass';
    punchFilter.frequency.setValueAtTime(2200, detonateAt);
    punchFilter.frequency.exponentialRampToValueAtTime(85, detonateAt + 1.0);
    punchFilter.Q.setValueAtTime(3.0, detonateAt);

    punchGain.gain.setValueAtTime(0.26, detonateAt);
    punchGain.gain.exponentialRampToValueAtTime(0.001, detonateAt + 1.02);

    punchOsc.connect(punchFilter);
    punchFilter.connect(punchGain);
    punchGain.connect(ctx.destination);
    punchOsc.start(detonateAt);
    punchOsc.stop(detonateAt + 1.05);

    // 4. Thunderous supernova explosion roar (sweeping lowpass noise)
    const roarNoise = ctx.createBufferSource();
    roarNoise.buffer = this.noiseBuffer;
    const roarFilter = ctx.createBiquadFilter();
    roarFilter.type = 'lowpass';
    roarFilter.frequency.setValueAtTime(4800, detonateAt);
    roarFilter.frequency.exponentialRampToValueAtTime(110, detonateAt + 1.7);

    const roarGain = ctx.createGain();
    roarGain.gain.setValueAtTime(0.001, detonateAt - 0.008);
    roarGain.gain.linearRampToValueAtTime(0.36, detonateAt + 0.02);
    roarGain.gain.exponentialRampToValueAtTime(0.001, detonateAt + 1.75);

    roarNoise.connect(roarFilter);
    roarFilter.connect(roarGain);
    roarGain.connect(ctx.destination);
    roarNoise.start(detonateAt - 0.008);
    roarNoise.stop(detonateAt + 1.78);

    // 5. Delayed Secondary Aftershock Boom (0.66s)
    const afterSub = ctx.createOscillator();
    const afterGain = ctx.createGain();
    afterSub.type = 'sine';
    afterSub.frequency.setValueAtTime(140, aftershockAt);
    afterSub.frequency.exponentialRampToValueAtTime(28, aftershockAt + 0.9);
    afterGain.gain.setValueAtTime(0.001, aftershockAt);
    afterGain.gain.linearRampToValueAtTime(0.28, aftershockAt + 0.02);
    afterGain.gain.exponentialRampToValueAtTime(0.001, aftershockAt + 0.95);
    afterSub.connect(afterGain);
    afterGain.connect(ctx.destination);
    afterSub.start(aftershockAt);
    afterSub.stop(aftershockAt + 0.98);

    // 6. Crystalline EMP shockwave harmonic shimmer tail
    const shimmerFreqs = [523.25, 783.99, 1046.5, 1567.98, 2093.0];
    shimmerFreqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = detonateAt + idx * 0.028;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.48, t + 1.25);

      gain.gain.setValueAtTime(0.068, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 1.3);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 1.34);
    });
  }

  public playShieldHit() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.28);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.31);
  }

  public playWaveClear() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  public playGameOver() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes = [392, 349.23, 311.13, 233.08];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.14;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(750, t);

      osc.frequency.setValueAtTime(f, t);
      osc.frequency.linearRampToValueAtTime(f * 0.92, t + 0.26);

      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.34);
    });
  }

  public dispose() {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.noiseBuffer = null;
    }
  }
}

export const hyperWarpAudio = new HyperWarpAudioEngine();
