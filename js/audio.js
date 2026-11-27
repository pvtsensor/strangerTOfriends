// Web Audio API subtle ambient synth + gentle editorial sound effects
// Always enabled; unlocks cleanly on the first user gesture with no visible toggle UI.

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.ambientGain = null;
    this.isPlaying = false;
    this.isEnabled = true;
    this.ambientTimer = null;
    this.chordIndex = 0;

    // Warm pentatonic / maj9 chords in Hz (Fmaj9, Cmaj7, Dm9, Bbmaj7)
    this.chords = [
      [174.61, 220.0, 261.63, 329.63, 392.0],
      [130.81, 196.0, 246.94, 293.66, 329.63],
      [146.83, 220.0, 261.63, 329.63, 392.0],
      [116.54, 174.61, 220.0, 293.66, 349.23],
    ];
  }

  ensureContext() {
    if (this.ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    try {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.7;
      this.masterGain.connect(this.ctx.destination);

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = 0.0;
      this.ambientGain.connect(this.masterGain);
      return true;
    } catch {
      return false;
    }
  }

  async enable() {
    if (!this.ensureContext()) return false;
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume().catch(() => {});
    }
    this.isEnabled = true;
    this.startAmbient();
    return true;
  }

  unlockOnFirstGesture() {
    const unlock = async () => {
      document.removeEventListener('pointerdown', unlock);
      document.removeEventListener('keydown', unlock);
      await this.enable();
    };
    document.addEventListener('pointerdown', unlock, { once: true });
    document.addEventListener('keydown', unlock, { once: true });
  }

  startAmbient() {
    if (!this.ctx || this.ctx.state !== 'running' || this.isPlaying) return;
    this.isPlaying = true;
    const now = this.ctx.currentTime;
    this.ambientGain.gain.cancelScheduledValues(now);
    this.ambientGain.gain.setTargetAtTime(0.18, now, 0.8);

    const playNextChord = () => {
      if (!this.isPlaying || !this.ctx || this.ctx.state !== 'running') return;
      const notes = this.chords[this.chordIndex % this.chords.length];
      this.chordIndex += 1;
      const t0 = this.ctx.currentTime;

      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const noteGain = this.ctx.createGain();

        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, t0);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(540, t0);

        const stagger = idx * 0.14;
        noteGain.gain.setValueAtTime(0.0001, t0 + stagger);
        noteGain.gain.linearRampToValueAtTime(0.032, t0 + stagger + 1.2);
        noteGain.gain.exponentialRampToValueAtTime(0.0008, t0 + stagger + 4.8);

        osc.connect(filter);
        filter.connect(noteGain);
        noteGain.connect(this.ambientGain);

        osc.start(t0 + stagger);
        osc.stop(t0 + stagger + 5.0);
      });
    };

    playNextChord();
    this.ambientTimer = window.setInterval(playNextChord, 4400);
  }

  playTone(freq, duration = 0.22, type = 'sine', volume = 0.08, delay = 0) {
    if (!this.ensureContext()) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().then(() => this.startAmbient()).catch(() => {});
    }
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  playSfx(kind = 'click') {
    switch (kind) {
      case 'click':
        this.playTone(523.25, 0.09, 'triangle', 0.055, 0);
        break;
      case 'bloom':
        this.playTone(392.0, 0.25, 'sine', 0.06, 0);
        this.playTone(493.88, 0.28, 'sine', 0.055, 0.07);
        this.playTone(587.33, 0.35, 'triangle', 0.05, 0.14);
        break;
      case 'chime':
        this.playTone(659.25, 0.32, 'sine', 0.055, 0);
        this.playTone(880.0, 0.42, 'sine', 0.045, 0.08);
        break;
      case 'sparkle':
        this.playTone(587.33, 0.24, 'sine', 0.05, 0);
        this.playTone(783.99, 0.28, 'sine', 0.05, 0.06);
        this.playTone(1046.5, 0.38, 'sine', 0.04, 0.12);
        break;
      case 'flip':
        this.playTone(329.63, 0.16, 'triangle', 0.045, 0);
        this.playTone(440.0, 0.2, 'sine', 0.04, 0.06);
        break;
      case 'envelope':
        this.playTone(261.63, 0.55, 'sine', 0.055, 0);
        this.playTone(329.63, 0.65, 'sine', 0.05, 0.1);
        this.playTone(392.0, 0.75, 'sine', 0.05, 0.2);
        this.playTone(523.25, 0.95, 'triangle', 0.045, 0.32);
        break;
      default:
        this.playTone(440, 0.12, 'sine', 0.05, 0);
    }
  }
}

export const soundEngine = new SoundEngine();

export function initAudio() {
  soundEngine.unlockOnFirstGesture();
}
