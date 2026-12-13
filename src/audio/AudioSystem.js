const DEFAULT_AUDIO = Object.freeze({
  masterVolume: 0.85,
  musicVolume: 0.18,
  sfxVolume: 0.62,
  musicEnabled: true,
  soundEnabled: true
});

const SOUND_PRESETS = Object.freeze({
  attack: Object.freeze({ frequency: 245, endFrequency: 125, duration: 0.11, type: "triangle", volume: 0.42 }),
  skill: Object.freeze({ frequency: 330, endFrequency: 660, duration: 0.24, type: "sine", volume: 0.5 }),
  hit: Object.freeze({ frequency: 145, endFrequency: 72, duration: 0.09, type: "square", volume: 0.27 }),
  pickup: Object.freeze({ frequency: 660, endFrequency: 990, duration: 0.14, type: "sine", volume: 0.42 }),
  heal: Object.freeze({ frequency: 440, endFrequency: 740, duration: 0.22, type: "sine", volume: 0.38 }),
  death: Object.freeze({ frequency: 190, endFrequency: 55, duration: 0.46, type: "triangle", volume: 0.45 }),
  quest: Object.freeze({ frequency: 587, endFrequency: 880, duration: 0.26, type: "sine", volume: 0.48 }),
  ui: Object.freeze({ frequency: 420, endFrequency: 520, duration: 0.07, type: "sine", volume: 0.2 }),
  click: Object.freeze({ frequency: 420, endFrequency: 340, duration: 0.045, type: "sine", volume: 0.12 })
});

function unit(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, Math.min(1, number)) : fallback;
}

export class AudioSystem {
  constructor(contextFactory = null) {
    this.contextFactory = contextFactory || (() => {
      const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
      return Context ? new Context() : null;
    });
    this.context = null;
    this.master = null;
    this.music = null;
    this.sfx = null;
    this.musicNodes = [];
    this.settings = { ...DEFAULT_AUDIO };
  }

  configure(settings = {}) {
    this.settings = {
      masterVolume: unit(settings.master ?? settings.masterVolume, DEFAULT_AUDIO.masterVolume),
      musicVolume: unit(settings.music ?? settings.musicVolume, DEFAULT_AUDIO.musicVolume),
      sfxVolume: unit(settings.effects ?? settings.sfxVolume, DEFAULT_AUDIO.sfxVolume),
      musicEnabled: settings.musicEnabled !== false,
      soundEnabled: settings.muted !== true && settings.soundEnabled !== false,
      muted: settings.muted === true
    };
    this.applyGains();
    if (this.context) {
      if (this.settings.musicEnabled && !this.settings.muted) this.startMusic();
      else this.stopMusic();
    }
    return { ...this.settings };
  }

  ensureGraph() {
    if (this.context) return true;
    try {
      this.context = this.contextFactory();
      if (!this.context) return false;
      this.master = this.context.createGain();
      this.music = this.context.createGain();
      this.sfx = this.context.createGain();
      this.music.connect(this.master);
      this.sfx.connect(this.master);
      this.master.connect(this.context.destination);
      this.applyGains();
      return true;
    } catch (error) {
      this.context = null;
      this.master = this.music = this.sfx = null;
      return false;
    }
  }

  applyGains() {
    if (!this.context || !this.master || !this.music || !this.sfx) return;
    const now = this.context.currentTime || 0;
    this.master.gain.setTargetAtTime(this.settings.muted ? 0 : this.settings.masterVolume, now, 0.04);
    this.music.gain.setTargetAtTime(this.settings.musicEnabled ? this.settings.musicVolume : 0, now, 0.08);
    this.sfx.gain.setTargetAtTime(this.settings.soundEnabled ? this.settings.sfxVolume : 0, now, 0.025);
  }

  async unlock() {
    if (!this.ensureGraph()) return false;
    try {
      if (this.context.state === "suspended") await this.context.resume();
      if (this.settings.musicEnabled && !this.settings.muted) this.startMusic();
      return this.context.state === "running" || !this.context.state;
    } catch (error) {
      return false;
    }
  }

  startMusic() {
    if (!this.context || !this.music || !this.settings.musicEnabled || this.musicNodes.length) return;
    const layers = [
      { frequency: 110, type: "sine", volume: 0.34 },
      { frequency: 164.81, type: "sine", volume: 0.22 },
      { frequency: 220, type: "triangle", volume: 0.09 }
    ];
    for (const layer of layers) {
      try {
        const oscillator = this.context.createOscillator();
        const envelope = this.context.createGain();
        oscillator.type = layer.type;
        oscillator.frequency.value = layer.frequency;
        envelope.gain.value = layer.volume;
        oscillator.connect(envelope);
        envelope.connect(this.music);
        oscillator.start();
        this.musicNodes.push({ oscillator, envelope });
      } catch (error) {
        this.stopMusic();
        return;
      }
    }
  }

  stopMusic() {
    for (const node of this.musicNodes) {
      try { node.oscillator.stop(); } catch (error) {}
      try { node.oscillator.disconnect(); node.envelope.disconnect(); } catch (error) {}
    }
    this.musicNodes = [];
  }

  tone({ frequency, endFrequency, duration, type, volume }, delay = 0) {
    if (!this.context || !this.sfx || !this.settings.soundEnabled) return false;
    try {
      const start = this.context.currentTime + Math.max(0, delay);
      const oscillator = this.context.createOscillator();
      const envelope = this.context.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(Math.max(20, frequency), start);
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), start + duration);
      envelope.gain.setValueAtTime(0.0001, start);
      envelope.gain.linearRampToValueAtTime(Math.max(0.0001, volume), start + Math.min(0.015, duration * 0.25));
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(envelope);
      envelope.connect(this.sfx);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.025);
      oscillator.onended = () => {
        try { oscillator.disconnect(); envelope.disconnect(); } catch (error) {}
      };
      return true;
    } catch (error) {
      return false;
    }
  }

  play(name) {
    if (!this.context || this.context.state === "suspended" || !this.settings.soundEnabled) return false;
    if (name === "level" || name === "levelUp") {
      const notes = [523.25, 659.25, 783.99];
      notes.forEach((frequency, index) => this.tone({
        frequency, endFrequency: frequency * 1.08, duration: 0.2, type: "sine", volume: 0.42
      }, index * 0.12));
      return true;
    }
    const preset = SOUND_PRESETS[name];
    return preset ? this.tone(preset) : false;
  }

  dispose() {
    this.stopMusic();
    try { this.context?.close?.(); } catch (error) {}
    this.context = null;
    this.master = this.music = this.sfx = null;
  }
}

export const AUDIO_SOUND_NAMES = Object.freeze(Object.keys(SOUND_PRESETS));
