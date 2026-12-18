// Procedural Web Audio API synthesizer for music and SFX

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.musicVolume = 0.6;
    this.sfxVolume = 0.75;
    this.muted = false;
    this.currentTrack = null;
    this.musicTimer = null;
    this.step = 0;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.musicGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();
    this.musicGain.connect(this.ctx.destination);
    this.sfxGain.connect(this.ctx.destination);
    this.applyVolumes();
  }

  applySettings(settings) {
    this.musicVolume = settings.musicVolume;
    this.sfxVolume = settings.sfxVolume;
    this.muted = settings.muted;
    this.applyVolumes();
  }

  applyVolumes() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const mVol = this.muted ? 0 : this.musicVolume * 0.35;
    const sVol = this.muted ? 0 : this.sfxVolume * 0.55;
    this.musicGain.gain.setTargetAtTime(mVol, now, 0.05);
    this.sfxGain.gain.setTargetAtTime(sVol, now, 0.03);
  }

  playTone(freq, duration, type = 'sine', gainVal = 0.3, target = 'sfx', slideTo = null) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(g);
    g.connect(target === 'music' ? this.musicGain : this.sfxGain);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playUI() {
    this.init();
    this.playTone(640, 0.08, 'triangle', 0.2, 'sfx', 880);
  }

  playPickup() {
    this.init();
    this.playTone(523.25, 0.12, 'sine', 0.35, 'sfx', 783.99);
    setTimeout(() => this.playTone(783.99, 0.16, 'triangle', 0.3, 'sfx', 1046.5), 70);
  }

  playDelivery() {
    this.init();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      setTimeout(() => this.playTone(n, 0.18, 'sine', 0.32, 'sfx'), i * 65);
    });
  }

  playCollision() {
    this.init();
    this.playTone(140, 0.28, 'sawtooth', 0.45, 'sfx', 45);
    this.playTone(95, 0.32, 'square', 0.3, 'sfx', 32);
  }

  playWin() {
    this.init();
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    fanfare.forEach((n, i) => {
      setTimeout(() => this.playTone(n, 0.26, 'triangle', 0.35, 'sfx'), i * 95);
    });
  }

  playLose() {
    this.init();
    const notes = [349.23, 311.13, 261.63, 196.0];
    notes.forEach((n, i) => {
      setTimeout(() => this.playTone(n, 0.3, 'sawtooth', 0.28, 'sfx'), i * 130);
    });
  }

  playWarning() {
    this.init();
    this.playTone(880, 0.09, 'square', 0.14, 'sfx', 660);
  }

  startMusic(trackName) {
    if (this.currentTrack === trackName) return;
    this.stopMusic();
    this.currentTrack = trackName;
    this.step = 0;

    const intervalMs = trackName === 'level2' ? 320 : 520;
    this.musicTimer = setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || this.muted) return;

      if (trackName === 'menu' || trackName === 'level1') {
        const scale = [220, 261.63, 329.63, 392.0, 440, 523.25];
        const note = scale[this.step % scale.length];
        this.playTone(note, 0.65, 'sine', 0.16, 'music');
        if (this.step % 4 === 0) {
          this.playTone(110, 1.2, 'triangle', 0.14, 'music');
        }
      } else if (trackName === 'level2') {
        const bass = [110, 110, 130.81, 146.83, 110, 110, 164.81, 146.83];
        const lead = [440, 523.25, 493.88, 392.0];
        this.playTone(bass[this.step % bass.length], 0.26, 'sawtooth', 0.14, 'music');
        if (this.step % 2 === 0) {
          this.playTone(lead[(this.step / 2) % lead.length], 0.22, 'triangle', 0.12, 'music');
        }
      }
      this.step++;
    }, intervalMs);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.currentTrack = null;
  }
}

const AudioEngine = new SoundEngine();
