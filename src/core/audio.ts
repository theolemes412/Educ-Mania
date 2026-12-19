// Synthesized retro Web Audio API engine (no external audio assets required)

class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxEnabled = true;
  private musicEnabled = false;
  private musicTimer: number | null = null;
  private musicStep = 0;

  private ensureContext(): AudioContext | null {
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

  public setConfig(sfx: boolean, music: boolean) {
    this.sfxEnabled = sfx;
    const prevMusic = this.musicEnabled;
    this.musicEnabled = music;
    if (music && !prevMusic) {
      this.startMusic();
    } else if (!music && prevMusic) {
      this.stopMusic();
    }
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.08,
    delay = 0,
    slideTo?: number
  ) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore audio errors on locked contexts
    }
  }

  public playClick() {
    this.tone(520, 0.055, 'triangle', 0.045, 0, 620);
  }

  public playKeyTick() {
    this.tone(920, 0.028, 'square', 0.018);
  }

  public playCorrect() {
    this.tone(523.25, 0.11, 'triangle', 0.085, 0);
    this.tone(659.25, 0.12, 'triangle', 0.085, 0.075);
    this.tone(783.99, 0.19, 'triangle', 0.09, 0.15);
  }

  public playCombo(combo: number) {
    const boost = Math.min(combo, 6) * 45;
    this.tone(523 + boost, 0.09, 'triangle', 0.085, 0);
    this.tone(659 + boost, 0.1, 'triangle', 0.085, 0.065);
    this.tone(880 + boost, 0.2, 'sine', 0.095, 0.13);
  }

  public playWrong() {
    this.tone(240, 0.14, 'sawtooth', 0.06, 0, 175);
    this.tone(175, 0.22, 'sawtooth', 0.055, 0.12, 130);
  }

  public playCoin() {
    this.tone(987.77, 0.07, 'square', 0.045, 0);
    this.tone(1318.51, 0.18, 'square', 0.045, 0.065);
  }

  public playLaser() {
    this.tone(860, 0.11, 'square', 0.04, 0, 220);
  }

  public playExplosion() {
    this.tone(160, 0.18, 'sawtooth', 0.065, 0, 48);
    this.tone(110, 0.22, 'square', 0.04, 0.03, 36);
  }

  public playJump() {
    this.tone(260, 0.14, 'square', 0.04, 0, 560);
  }

  public playPowerup() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, i) => this.tone(n, 0.09, 'triangle', 0.07, i * 0.055));
  }

  public playChest() {
    const notes = [392, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this.tone(n, 0.16, 'triangle', 0.085, i * 0.08));
  }

  public playVictory() {
    const notes = [523.25, 659.25, 783.99, 659.25, 1046.5];
    const delays = [0, 0.1, 0.2, 0.3, 0.42];
    const durs = [0.1, 0.1, 0.1, 0.1, 0.36];
    notes.forEach((n, i) => this.tone(n, durs[i], 'triangle', 0.09, delays[i]));
  }

  public playDefeat() {
    const notes = [392, 349.23, 329.63, 261.63];
    notes.forEach((n, i) => this.tone(n, 0.22, 'sawtooth', 0.045, i * 0.15));
  }

  private wakaToggle = false;

  public playSimonTone(index: number) {
    const freqs = [261.63, 329.63, 392.0, 523.25];
    this.tone(freqs[index % 4], 0.28, 'sine', 0.11);
  }

  public playWaka() {
    this.wakaToggle = !this.wakaToggle;
    if (this.wakaToggle) {
      this.tone(260, 0.065, 'triangle', 0.045, 0, 510);
    } else {
      this.tone(480, 0.065, 'triangle', 0.045, 0, 220);
    }
  }

  public playPacStart() {
    const notes = [493.88, 987.77, 739.99, 622.25, 987.77, 739.99, 622.25];
    notes.forEach((n, i) => this.tone(n, 0.09, 'square', 0.04, i * 0.09));
  }

  public playPacPower() {
    this.tone(220, 0.12, 'square', 0.045, 0, 620);
    this.tone(330, 0.14, 'square', 0.045, 0.1, 880);
  }

  public playPacEatGhost() {
    this.tone(300, 0.12, 'sawtooth', 0.055, 0, 960);
    this.tone(600, 0.12, 'square', 0.045, 0.08, 1280);
  }

  public playPacDeath() {
    const notes = [494, 466, 440, 415, 370, 330, 277, 220];
    notes.forEach((n, i) => this.tone(n, 0.085, 'sawtooth', 0.045, i * 0.075, n * 0.85));
  }

  public playPongHit() {
    this.tone(480, 0.045, 'square', 0.045);
  }

  public playPongWall() {
    this.tone(260, 0.04, 'square', 0.032);
  }

  public playPongScore() {
    this.tone(660, 0.08, 'square', 0.05, 0);
    this.tone(880, 0.14, 'square', 0.05, 0.08);
  }

  public startMusic() {
    if (this.musicTimer !== null || !this.musicEnabled) return;
    // Gentle upbeat pentatonic background loop
    const melody = [
      261.63, 0, 329.63, 392.0, 523.25, 0, 392.0, 329.63,
      293.66, 0, 349.23, 440.0, 392.0, 0, 329.63, 293.66,
    ];
    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;
      const freq = melody[this.musicStep % melody.length];
      this.musicStep++;
      if (!freq) return;
      try {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.022, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.26);
      } catch {
        // Ignore
      }
    }, 280);
  }

  public stopMusic() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const sound = new SoundEngine();
