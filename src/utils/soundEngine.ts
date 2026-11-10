import { SoundProfile } from '../types';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private volume: number = 0.6;
  private enabled: boolean = true;

  private init() {
    if (typeof window === 'undefined') return;

    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(this.enabled ? this.volume : 0, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);
      }
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private ensureRunning(scheduleSound: (ctx: AudioContext, masterGain: GainNode) => void) {
    this.init();
    const ctx = this.ctx;
    const masterGain = this.masterGain;
    if (!ctx || !masterGain) return;

    if (ctx.state === 'running') {
      scheduleSound(ctx, masterGain);
      return;
    }

    ctx.resume()
      .then(() => {
        if (this.ctx === ctx && this.masterGain === masterGain && ctx.state === 'running' && this.enabled) {
          scheduleSound(ctx, masterGain);
        }
      })
      .catch(() => {});
  }

  public setVolume(vol: number) {
    if (!Number.isFinite(vol)) return;
    this.volume = Math.max(0, Math.min(1, vol));
    try {
      if (this.ctx && this.masterGain) {
        this.masterGain.gain.setValueAtTime(this.enabled ? this.volume : 0, this.ctx.currentTime);
      }
    } catch {
      // Ignore AudioContext state errors
    }
  }

  public setEnabled(enabled: boolean) {
    this.enabled = Boolean(enabled);
    try {
      if (this.ctx && this.masterGain) {
        this.masterGain.gain.setValueAtTime(this.enabled ? this.volume : 0, this.ctx.currentTime);
      }
    } catch {
      // Ignore AudioContext state errors
    }
  }

  public playKeyClick(profile: SoundProfile = 'tactile') {
    if (!this.enabled) return;
    try {
      this.ensureRunning((ctx, masterGain) => {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        // Mechanical switch profiles
        if (profile === 'clicky') {
          // Crisp dual-click transient (simulating MX Blue clickbar)
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(1200, now);
          osc.frequency.exponentialRampToValueAtTime(200, now + 0.025);
          gain.gain.setValueAtTime(0.22, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
        } else if (profile === 'thock') {
          // Deep dampened bottom-out (simulating lubed Gateron Black/Ink)
          osc.type = 'sine';
          osc.frequency.setValueAtTime(290, now);
          osc.frequency.exponentialRampToValueAtTime(75, now + 0.06);
          gain.gain.setValueAtTime(0.3, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
        } else if (profile === 'gentle') {
          // Very soft unobtrusive tick
          osc.type = 'sine';
          osc.frequency.setValueAtTime(650, now);
          osc.frequency.exponentialRampToValueAtTime(220, now + 0.02);
          gain.gain.setValueAtTime(0.12, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.022);
        } else if (profile === 'soft') {
          // Whisper silent tactile bump
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(380, now);
          osc.frequency.exponentialRampToValueAtTime(110, now + 0.035);
          gain.gain.setValueAtTime(0.14, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.038);
        } else {
          // Default tactile (MX Brown style)
          osc.type = 'sine';
          osc.frequency.setValueAtTime(540, now);
          osc.frequency.exponentialRampToValueAtTime(140, now + 0.04);
          gain.gain.setValueAtTime(0.2, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
        }

        osc.connect(gain);
        gain.connect(masterGain);
        osc.onended = () => {
          try {
            osc.disconnect();
            gain.disconnect();
          } catch {}
        };
        osc.start(now);
        osc.stop(now + 0.07);
      });
    } catch {
      // AudioContext silent fallback
    }
  }

  public playError() {
    if (!this.enabled) return;
    try {
      this.ensureRunning((ctx, masterGain) => {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.linearRampToValueAtTime(110, now + 0.09);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

        osc.connect(gain);
        gain.connect(masterGain);
        osc.onended = () => {
          try {
            osc.disconnect();
            gain.disconnect();
          } catch {}
        };
        osc.start(now);
        osc.stop(now + 0.1);
      });
    } catch {}
  }

  public playSuccessChime() {
    if (!this.enabled) return;
    try {
      this.ensureRunning((ctx, masterGain) => {
        // Joyful upward arpeggio: C5 -> E5 -> G5 -> C6
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((freq, idx) => {
          const now = ctx.currentTime + idx * 0.09;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);
          gain.gain.setValueAtTime(0.18, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

          osc.connect(gain);
          gain.connect(masterGain);
          osc.onended = () => {
            try {
              osc.disconnect();
              gain.disconnect();
            } catch {}
          };
          osc.start(now);
          osc.stop(now + 0.35);
        });
      });
    } catch {}
  }
}

export const soundEngine = new SoundEngine();
