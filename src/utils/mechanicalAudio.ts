/**
 * Synthesizes realistic mechanical keyboard switch audio using Web Audio oscillators:
 * - Tactile click transient (high-frequency exponential frequency drop)
 * - Bottom-out "thock" sound (resonant low-frequency sine thump)
 * - Distinct pitch for errors
 */
class MechanicalAudio {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;

  private initContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.isMuted = Boolean(muted);
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public toggleMuted(): boolean {
    this.isMuted = !this.isMuted;
    return this.isMuted;
  }

  public playKeyClick(isCorrect: boolean = true) {
    if (this.isMuted || typeof window === 'undefined') return;

    try {
      const ctx = this.initContext();
      if (!ctx || ctx.state !== 'running') return;

      const now = ctx.currentTime;

      // 1. Tactile Click Transient
      const clickOsc = ctx.createOscillator();
      const clickGain = ctx.createGain();

      clickOsc.type = isCorrect ? 'triangle' : 'sawtooth';
      clickOsc.frequency.setValueAtTime(isCorrect ? 520 : 160, now);
      clickOsc.frequency.exponentialRampToValueAtTime(isCorrect ? 140 : 80, now + 0.045);

      clickGain.gain.setValueAtTime(0.18, now);
      clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

      clickOsc.connect(clickGain);
      clickGain.connect(ctx.destination);

      clickOsc.start(now);
      clickOsc.stop(now + 0.05);

      // 2. Bottom-Out Thock Resonance
      const thockOsc = ctx.createOscillator();
      const thockGain = ctx.createGain();

      thockOsc.type = 'sine';
      thockOsc.frequency.setValueAtTime(isCorrect ? 180 : 95, now + 0.01);
      thockOsc.frequency.exponentialRampToValueAtTime(45, now + 0.065);

      thockGain.gain.setValueAtTime(0.24, now + 0.01);
      thockGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

      thockOsc.connect(thockGain);
      thockGain.connect(ctx.destination);

      thockOsc.start(now + 0.01);
      thockOsc.stop(now + 0.07);
    } catch {
      // AudioContext state error safely handled
    }
  }
}

export const mechanicalAudio = new MechanicalAudio();
