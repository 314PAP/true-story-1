class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private vibrationEnabled = true;
  private unlocked = false;

  constructor() {
    if (typeof window !== 'undefined') {
      const unlock = () => {
        this.unlocked = true;
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => undefined);
        }
      };
      window.addEventListener('pointerdown', unlock, { passive: true, capture: true });
      window.addEventListener('keydown', unlock, { passive: true, capture: true });
      window.addEventListener('touchstart', unlock, { passive: true, capture: true });
    }
  }

  setEnabled(on: boolean): void {
    this.enabled = on;
  }

  setVibration(on: boolean): void {
    this.vibrationEnabled = on;
  }

  private ensureCtx(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    const uaActive = Boolean((navigator as { userActivation?: { hasBeenActive?: boolean } }).userActivation?.hasBeenActive);
    if (!this.unlocked && !uaActive) return null;
    this.unlocked = true;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  vibrate(pattern: number | number[] = 18): void {
    if (!this.vibrationEnabled) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // ignore unsupported browsers
      }
    }
  }

  private tone(freq: number, dur: number, type: OscillatorType = 'sine', gainVal = 0.08, endFreq?: number): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playClick(): void {
    this.tone(520, 0.07, 'triangle', 0.055, 680);
  }

  playGrind(): void {
    this.tone(110 + Math.random() * 25, 0.09, 'sawtooth', 0.035, 92);
  }

  playVacuum(): void {
    this.tone(240 + Math.random() * 40, 0.11, 'sine', 0.04, 180);
  }

  playBrush(): void {
    this.tone(320 + Math.random() * 35, 0.08, 'triangle', 0.04, 260);
  }

  playCut(): void {
    this.tone(760, 0.09, 'square', 0.04, 240);
    this.vibrate(14);
  }

  playWeld(good: boolean): void {
    if (good) {
      this.tone(420 + Math.random() * 30, 0.08, 'sawtooth', 0.035, 490);
    } else {
      this.tone(190, 0.12, 'sawtooth', 0.055, 130);
      this.vibrate([20, 30, 20]);
    }
  }

  playNail(): void {
    this.tone(180, 0.09, 'triangle', 0.09, 70);
    this.vibrate(16);
  }

  playPhone(): void {
    this.tone(740, 0.12, 'sine', 0.06, 740);
    setTimeout(() => this.tone(920, 0.14, 'sine', 0.06, 920), 140);
    this.vibrate([45, 40, 45]);
  }

  playCrystal(): void {
    this.tone(523.25, 0.2, 'sine', 0.08);
    setTimeout(() => this.tone(659.25, 0.22, 'sine', 0.08), 90);
    setTimeout(() => this.tone(783.99, 0.3, 'triangle', 0.08), 180);
    setTimeout(() => this.tone(1046.5, 0.45, 'sine', 0.07), 270);
    this.vibrate([20, 25, 35]);
  }

  playStepDone(): void {
    this.tone(440, 0.12, 'triangle', 0.08);
    setTimeout(() => this.tone(554.37, 0.12, 'triangle', 0.08), 90);
    setTimeout(() => this.tone(659.25, 0.22, 'triangle', 0.08), 180);
    this.vibrate(25);
  }

  playVictory(): void {
    const notes = [392, 523.25, 659.25, 783.99];
    notes.forEach((n, i) => {
      setTimeout(() => this.tone(n, 0.28, 'triangle', 0.09), i * 110);
    });
    this.vibrate([30, 40, 50]);
  }

  playHit(): void {
    this.tone(145, 0.16, 'sawtooth', 0.08, 60);
    this.vibrate(40);
  }

  playRaceTick(go: boolean): void {
    this.tone(go ? 880 : 440, go ? 0.28 : 0.12, 'triangle', 0.08);
  }
}

export const soundEngine = new SoundEngine();
