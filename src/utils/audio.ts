class ArcadeAudio {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') {
      return null;
    }
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        return null;
      }
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public jump(): void {
    this.playTone(260, 520, 0.12, 'triangle', 0.07);
  }

  public doubleJump(): void {
    this.playTone(420, 780, 0.13, 'sine', 0.075);
  }

  public catchPiece(streak: number): void {
    const semitoneBoost = Math.min(streak, 12);
    const base = 523.25 * Math.pow(2, semitoneBoost / 24);
    this.playTone(base, base * 1.25, 0.09, 'triangle', 0.085);
    this.playTone(base * 1.5, base * 1.5, 0.1, 'sine', 0.06, 0.045);
  }

  public catchGold(): void {
    this.playTone(659.25, 659.25, 0.08, 'triangle', 0.08, 0);
    this.playTone(880, 880, 0.09, 'triangle', 0.08, 0.06);
    this.playTone(1318.5, 1318.5, 0.14, 'sine', 0.085, 0.12);
  }

  public catchMagic(): void {
    const notes = [587.33, 739.99, 880, 1174.66, 1479.98];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.05, 0.14, 'sine', 0.08, idx * 0.055);
    });
  }

  public catchHeart(): void {
    this.playTone(440, 660, 0.11, 'sine', 0.08, 0);
    this.playTone(660, 880, 0.14, 'sine', 0.08, 0.08);
  }

  public hitObstacle(): void {
    this.playTone(170, 58, 0.22, 'sawtooth', 0.09);
  }

  public victory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n, 0.18, 'triangle', 0.085, idx * 0.09);
    });
  }

  public gameOver(): void {
    this.playTone(349.23, 293.66, 0.18, 'triangle', 0.08, 0);
    this.playTone(261.63, 196.0, 0.28, 'triangle', 0.08, 0.17);
  }
}

export const arcadeAudio = new ArcadeAudio();
