class FishFrenzyAudio {
  private ctx: AudioContext | null = null;
  private muted = false;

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

  public setMuted(val: boolean): void {
    this.muted = val;
  }

  /**
   * Epic 4-layer underwater CHOMP ("CẠP!") + suction vortex + big juicy SWALLOW ("NUỐT ỰC!")
   * Scales heavier and deeper as fishTier rises (1..10) and brighter as combo climbs!
   */
  public playChomp(combo: number, fishTier: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const weight = 1 + (fishTier - 1) * 0.085;
    const comboBoost = Math.min(1.38, 1 + combo * 0.025);
    const pitch = comboBoost * Math.max(0.58, 1.12 - (fishTier - 1) * 0.055);

    // 1. Sub-Bass Impact Thump ("CẠP!" jaw-slam weight)
    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(145 * pitch, now);
    thump.frequency.exponentialRampToValueAtTime(42, now + 0.14);
    thumpGain.gain.setValueAtTime(Math.min(0.32, 0.19 * weight), now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.155);
    thump.connect(thumpGain);
    thumpGain.connect(ctx.destination);
    thump.start(now);
    thump.stop(now + 0.16);

    // 2. Crisp Crunchy Jaw Snap + Water Suction Whoosh
    const snapLen = Math.floor(ctx.sampleRate * 0.11);
    const snapBuf = ctx.createBuffer(1, snapLen, ctx.sampleRate);
    const snapData = snapBuf.getChannelData(0);
    for (let i = 0; i < snapLen; i++) {
      const env = Math.exp(-i / (snapLen * 0.36));
      snapData[i] = (Math.random() * 2 - 1) * env;
    }
    const snapNoise = ctx.createBufferSource();
    snapNoise.buffer = snapBuf;
    const snapFilter = ctx.createBiquadFilter();
    snapFilter.type = 'bandpass';
    snapFilter.frequency.setValueAtTime(420 * pitch, now);
    snapFilter.frequency.exponentialRampToValueAtTime(1680 * pitch, now + 0.09);
    snapFilter.Q.value = 1.9;
    const snapNoiseGain = ctx.createGain();
    snapNoiseGain.gain.setValueAtTime(Math.min(0.26, 0.16 * weight), now);
    snapNoiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    snapNoise.connect(snapFilter);
    snapFilter.connect(snapNoiseGain);
    snapNoiseGain.connect(ctx.destination);
    snapNoise.start(now);

    // Crisp percussive tooth clack
    const clack = ctx.createOscillator();
    const clackGain = ctx.createGain();
    clack.type = 'triangle';
    clack.frequency.setValueAtTime(460 * pitch, now + 0.015);
    clack.frequency.exponentialRampToValueAtTime(110 * pitch, now + 0.095);
    clackGain.gain.setValueAtTime(0.24, now + 0.015);
    clackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.105);
    clack.connect(clackGain);
    clackGain.connect(ctx.destination);
    clack.start(now + 0.015);
    clack.stop(now + 0.11);

    // 3. Big Resonant "NUỐT ỰC!" Throat Gulp (rich double pitch-bend formant sweep!)
    const gulp = ctx.createOscillator();
    const gulpFilter = ctx.createBiquadFilter();
    const gulpGain = ctx.createGain();
    gulp.type = 'sine';
    gulp.frequency.setValueAtTime(165 * pitch, now + 0.085);
    gulp.frequency.exponentialRampToValueAtTime(460 * pitch, now + 0.165);
    gulp.frequency.exponentialRampToValueAtTime(185 * pitch, now + 0.235);
    gulp.frequency.exponentialRampToValueAtTime(340 * pitch, now + 0.29);
    gulpFilter.type = 'lowpass';
    gulpFilter.frequency.setValueAtTime(980 * pitch, now + 0.085);
    gulpGain.gain.setValueAtTime(0.001, now + 0.08);
    gulpGain.gain.linearRampToValueAtTime(Math.min(0.28, 0.2 * weight), now + 0.11);
    gulpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.31);
    gulp.connect(gulpFilter);
    gulpFilter.connect(gulpGain);
    gulpGain.connect(ctx.destination);
    gulp.start(now + 0.08);
    gulp.stop(now + 0.32);

    // 4. Sparkling Double Bubble-Pop Flourish right out of the gills!
    [0.145, 0.215].forEach((delay, idx) => {
      const pop = ctx.createOscillator();
      const popGain = ctx.createGain();
      pop.type = 'sine';
      const baseF = (idx === 0 ? 520 : 740) * pitch;
      pop.frequency.setValueAtTime(baseF, now + delay);
      pop.frequency.exponentialRampToValueAtTime(baseF * 1.85, now + delay + 0.065);
      popGain.gain.setValueAtTime(0.11, now + delay);
      popGain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.075);
      pop.connect(popGain);
      popGain.connect(ctx.destination);
      pop.start(now + delay);
      pop.stop(now + delay + 0.08);
    });
  }

  /** Left-Click Dash Bite water propulsion swoosh */
  public playDash(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const bufferSize = Math.floor(ctx.sampleRate * 0.16);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(1450, now + 0.14);
    filter.Q.value = 1.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  /** Right-Click Evasive Spin bubble swirl */
  public playDodge(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.11);
    osc.frequency.exponentialRampToValueAtTime(410, now + 0.22);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  /** Shimmering harmonic arpeggio when growing to the next fish Tier */
  public playLevelUp(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.06;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.32);
    });
  }

  /** Fatal predator jaw crunch + booming deep swallow gulp (1-life Game Over) */
  public playPredatorBite(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Deep sub jaw slam
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(125, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.42);
    subGain.gain.setValueAtTime(0.32, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.48);

    // Sawtooth crunch
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(185, now);
    osc.frequency.exponentialRampToValueAtTime(44, now + 0.42);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 540;
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.48);

    // Water splash
    const bufferSize = Math.floor(ctx.sampleRate * 0.38);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const nFilter = ctx.createBiquadFilter();
    nFilter.type = 'lowpass';
    nFilter.frequency.value = 680;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.24, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    noise.connect(nFilter);
    nFilter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);

    // Heavy bass swallow "ỰC!"
    const gulp = ctx.createOscillator();
    const gGain = ctx.createGain();
    gulp.type = 'sine';
    gulp.frequency.setValueAtTime(98, now + 0.16);
    gulp.frequency.exponentialRampToValueAtTime(245, now + 0.27);
    gulp.frequency.exponentialRampToValueAtTime(72, now + 0.44);
    gGain.gain.setValueAtTime(0.24, now + 0.16);
    gGain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    gulp.connect(gGain);
    gGain.connect(ctx.destination);
    gulp.start(now + 0.16);
    gulp.stop(now + 0.47);
  }

  /** Victory chime */
  public playVictory(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }
}

export const fishFrenzyAudio = new FishFrenzyAudio();
