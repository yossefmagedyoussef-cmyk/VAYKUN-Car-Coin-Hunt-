import { CarCategory, LevelTheme } from './types';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private muted: boolean;
  private started = false;
  private carCategory: CarCategory = 'classic';
  private musicTimer: number | null = null;
  private musicTheme: LevelTheme | null = null;
  private musicStep = 0;
  private musicPlaying = false;

  constructor(initialMuted = false) {
    this.muted = initialMuted;
  }

  public setCarCategory(category: CarCategory): void {
    this.carCategory = category;
    if (!this.engineOsc || !this.engineSubOsc || !this.engineFilter) return;
    if (category === 'electric') {
      this.engineOsc.type = 'sine';
      this.engineSubOsc.type = 'sine';
      this.engineFilter.Q.value = 1.2;
    } else if (category === 'rollsroyce') {
      this.engineOsc.type = 'triangle';
      this.engineSubOsc.type = 'sine';
      this.engineFilter.Q.value = 0.9;
    } else if (category === 'offroad') {
      this.engineOsc.type = 'square';
      this.engineSubOsc.type = 'sawtooth';
      this.engineFilter.Q.value = 3.2;
    } else if (category === 'supercar') {
      this.engineOsc.type = 'sawtooth';
      this.engineSubOsc.type = 'sawtooth';
      this.engineFilter.Q.value = 3.6;
    } else if (category === 'classic') {
      this.engineOsc.type = 'sawtooth';
      this.engineSubOsc.type = 'square';
      this.engineFilter.Q.value = 2.6;
    } else if (category === 'suv') {
      this.engineOsc.type = 'triangle';
      this.engineSubOsc.type = 'sawtooth';
      this.engineFilter.Q.value = 2.0;
    } else {
      this.engineOsc.type = 'sawtooth';
      this.engineSubOsc.type = 'triangle';
      this.engineFilter.Q.value = 2.8;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.45, this.ctx.currentTime, 0.04);
    }
  }

  public unlock(): void {
    if (this.started && this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.45;
      this.masterGain.connect(this.ctx.destination);

      // Subtle procedural arcade engine drone
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 62;

      this.engineSubOsc = this.ctx.createOscillator();
      this.engineSubOsc.type = 'triangle';
      this.engineSubOsc.frequency.value = 31;

      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 210;
      this.engineFilter.Q.value = 2.5;

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;

      this.engineOsc.connect(this.engineFilter);
      this.engineSubOsc.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.masterGain);

      this.engineOsc.start();
      this.engineSubOsc.start();
      this.started = true;
      this.setCarCategory(this.carCategory);
    } catch {
      // Ignore environments blocking audio context creation
    }
  }

  public updateEngine(
    active: boolean,
    speedRatio: number,
    boosting: boolean,
    braking = false,
  ): void {
    if (!this.ctx || !this.engineOsc || !this.engineSubOsc || !this.engineFilter || !this.engineGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const clamped = Math.max(0, Math.min(1.8, speedRatio));
    const cat = this.carCategory;

    let baseHz = 52;
    let pitchSpan = 128;
    let subRatio = 0.5;
    let filterBase = 175;
    let filterSpan = 440;
    let volBase = 0.075;

    if (cat === 'electric') {
      baseHz = 140;
      pitchSpan = 360;
      subRatio = 1.5;
      filterBase = 520;
      filterSpan = 1400;
      volBase = 0.036;
    } else if (cat === 'rollsroyce') {
      baseHz = 44;
      pitchSpan = 72;
      subRatio = 0.5;
      filterBase = 140;
      filterSpan = 210;
      volBase = 0.042;
    } else if (cat === 'supercar') {
      baseHz = 78;
      pitchSpan = 220;
      subRatio = 1.015;
      filterBase = 280;
      filterSpan = 880;
      volBase = 0.095;
    } else if (cat === 'sports') {
      baseHz = 62;
      pitchSpan = 165;
      subRatio = 0.5;
      filterBase = 210;
      filterSpan = 600;
      volBase = 0.082;
    } else if (cat === 'classic') {
      baseHz = 42;
      pitchSpan = 96;
      subRatio = 0.5;
      filterBase = 160;
      filterSpan = 360;
      volBase = 0.086;
    } else if (cat === 'offroad') {
      baseHz = 38;
      pitchSpan = 86;
      subRatio = 0.5;
      filterBase = 150;
      filterSpan = 340;
      volBase = 0.088;
    } else if (cat === 'suv') {
      baseHz = 46;
      pitchSpan = 98;
      subRatio = 0.5;
      filterBase = 165;
      filterSpan = 350;
      volBase = 0.072;
    }

    const boostAdd = cat === 'electric' ? 140 : boosting ? 54 : 0;
    const brakeSub = braking ? (cat === 'electric' ? 40 : 16) : 0;
    const targetFreq = baseHz + clamped * pitchSpan + (boosting ? boostAdd : 0) - brakeSub;
    const targetFilter = filterBase + clamped * filterSpan + (boosting ? 360 : 0) - (braking ? 70 : 0);
    const targetVol = active
      ? boosting
        ? volBase * 1.55
        : braking
          ? volBase * 0.65
          : volBase + clamped * (cat === 'electric' ? 0.015 : 0.026)
      : 0;

    this.engineOsc.frequency.setTargetAtTime(Math.max(32, targetFreq), now, 0.05);
    this.engineSubOsc.frequency.setTargetAtTime(Math.max(22, targetFreq * subRatio), now, 0.05);
    this.engineFilter.frequency.setTargetAtTime(Math.max(110, targetFilter), now, 0.07);
    this.engineGain.gain.setTargetAtTime(targetVol, now, 0.06);
  }

  public playCoin(combo: number): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const semitones = Math.min(combo, 12);
    const baseFreq = 780 * Math.pow(2, semitones / 12);

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.48, now + 0.065);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public playCrash(fatal: boolean): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    // Low thud
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(fatal ? 130 : 170, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + (fatal ? 0.45 : 0.24));

    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (fatal ? 0.5 : 0.28));

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + (fatal ? 0.52 : 0.3));

    // Metallic crunch noise burst
    const len = Math.floor(this.ctx.sampleRate * (fatal ? 0.36 : 0.18));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 640;
    filter.Q.value = 1.2;

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.28, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + (fatal ? 0.34 : 0.17));

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(now);
  }

  public playBoost(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.28);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.34);
  }

  public playLevelComplete(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const now = this.ctx.currentTime;
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const start = now + idx * 0.095;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.22, start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.38);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.4);
    });
  }

  public playClick(success = false): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(success ? 620 : 420, now);
    osc.frequency.exponentialRampToValueAtTime(success ? 920 : 280, now + 0.07);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playGearShift(gear: number): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    // 1. Tactile mechanical latch clunk
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    const base = 140 + Math.max(-1, gear) * 30;
    osc.frequency.setValueAtTime(base * 1.75, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.5, now + 0.09);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.13);

    // 2. Brief turbo/exhaust shift whoosh
    const len = Math.floor(this.ctx.sampleRate * 0.1);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = gear >= 3 ? 1150 : 780;
    filter.Q.value = 1.6;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.11, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(now);
  }

  public playBrake(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.16);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(920, now + 0.15);
    filter.Q.value = 3.5;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.06, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(now);
  }

  public playJump(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.13);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playSwordSlash(powered = true): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    // Energy blade swoosh
    const len = Math.floor(this.ctx.sampleRate * 0.18);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(powered ? 2100 : 1200, now);
    filter.frequency.exponentialRampToValueAtTime(powered ? 420 : 280, now + 0.17);
    filter.Q.value = 2.0;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.22, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(now);

    if (powered) {
      // Bright sci-fi energy hum chime
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.14);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.17);
    }
  }

  public playFuelPickup(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [360, 540, 720].forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + i * 0.055;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.25, t + 0.08);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.22, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public playOutOfFuel(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.55);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.62);
  }

  public setCountryMusic(theme: LevelTheme | null, playing: boolean): void {
    const themeChanged = this.musicTheme?.id !== theme?.id;
    this.musicTheme = theme;
    this.musicPlaying = playing && Boolean(theme);

    if (!this.musicPlaying) {
      this.stopMusicTimer();
      return;
    }

    if (themeChanged) {
      this.musicStep = 0;
      this.stopMusicTimer();
    }

    if (this.musicTimer === null && theme) {
      const tempo = Math.max(210, Math.min(480, theme.musicTempoMs || 320));
      this.musicTimer = window.setInterval(() => {
        this.playMusicStep();
      }, tempo);
    }
  }

  public stopMusic(): void {
    this.musicPlaying = false;
    this.stopMusicTimer();
  }

  private stopMusicTimer(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playMusicStep(): void {
    if (!this.musicPlaying || !this.musicTheme || !this.ctx || !this.masterGain || this.muted) return;
    if (this.ctx.state !== 'running') return;

    const scale = this.musicTheme.musicScale;
    if (!scale || scale.length === 0) return;

    const now = this.ctx.currentTime;
    const step = this.musicStep++;
    const pattern = [0, 2, 4, 3, 5, 4, 2, 1, 0, 3, 5, 6, 4, 2, 3, 1];
    const noteIdx = pattern[step % pattern.length] % scale.length;
    const freq = scale[noteIdx];

    // Soft melodic arpeggio voice
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const isSynthCity =
      this.musicTheme.id === 'tokyo' ||
      this.musicTheme.id === 'newyork' ||
      this.musicTheme.id === 'dubai';
    const isBell = this.musicTheme.id === 'swissalps' || this.musicTheme.id === 'paris';
    osc.type = isSynthCity ? 'triangle' : isBell ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    const dur = Math.min(0.45, (this.musicTheme.musicTempoMs || 320) / 850);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(isBell ? 0.048 : 0.04, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = isSynthCity ? 1800 : 1250;

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);

    // Subtle warm bass root pulse every 4 beats
    if (step % 4 === 0) {
      const bass = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      bass.type = 'sine';
      bass.frequency.setValueAtTime(scale[0] * 0.5, now);
      bGain.gain.setValueAtTime(0.001, now);
      bGain.gain.linearRampToValueAtTime(0.055, now + 0.02);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + dur * 2.2);
      bass.connect(bGain);
      bGain.connect(this.masterGain);
      bass.start(now);
      bass.stop(now + dur * 2.3);
    }
  }

  public dispose(): void {
    this.stopMusic();
    try {
      this.engineOsc?.stop();
      this.engineSubOsc?.stop();
      void this.ctx?.close();
    } catch {
      // Ignore cleanup errors
    }
    this.ctx = null;
    this.masterGain = null;
    this.engineOsc = null;
    this.engineSubOsc = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.started = false;
  }
}
