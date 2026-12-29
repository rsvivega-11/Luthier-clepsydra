// Procedural Web Audio API synthesizer for Soundboard-Fret Clepsydra
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freq, duration, type = "sine", volume = 0.12, slideTo = null) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playJump() {
    this.playTone(220, 0.14, "triangle", 0.12, 420);
  }

  playDrip() {
    this.playTone(880 + Math.random() * 160, 0.07, "sine", 0.045, 520);
  }

  playInteract() {
    this.playTone(440, 0.08, "triangle", 0.1, 560);
  }

  playGateOpen() {
    this.playTone(330, 0.18, "triangle", 0.14, 495);
    setTimeout(() => this.playTone(660, 0.25, "sine", 0.12), 70);
  }

  playGateClose() {
    this.playTone(260, 0.16, "sawtooth", 0.07, 150);
  }

  playFrictionSwitch(isZero) {
    if (isZero) {
      this.playTone(520, 0.15, "sine", 0.1, 780);
    } else {
      this.playTone(340, 0.15, "square", 0.07, 220);
    }
  }

  playStringHazard() {
    this.playTone(135, 0.35, "sawtooth", 0.16, 75);
    this.playTone(143, 0.35, "sawtooth", 0.14, 72);
  }

  playCheckpoint() {
    this.playTone(523.25, 0.12, "triangle", 0.1);
    setTimeout(() => this.playTone(659.25, 0.16, "triangle", 0.1), 90);
  }

  playWin() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.24, "triangle", 0.13), idx * 95);
    });
  }
}

window.soundEngine = new SoundEngine();
