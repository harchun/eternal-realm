const DEFAULT_AUDIO = Object.freeze({
  masterVolume: 0.7,
  musicVolume: 0.22,
  sfxVolume: 0.7,
  musicEnabled: true,
  soundEnabled: true
});

const SOUND_PRESETS = Object.freeze({
  attack: Object.freeze({ frequency: 245, endFrequency: 125, duration: 0.11, type: "triangle", volume: 0.42 }),
  skill: Object.freeze({ frequency: 330, endFrequency: 660, duration: 0.24, type: "sine", volume: 0.5 }),
  hit: Object.freeze({ frequency: 145, endFrequency: 72, duration: 0.09, type: "square", volume: 0.27 }),
  pickup: Object.freeze({ frequency: 660, endFrequency: 990, duration: 0.14, type: "sine", volume: 0.42 }),
  equipment_pickup: Object.freeze({ frequency: 740, endFrequency: 1480, duration: 0.28, type: "sine", volume: 0.48 }),
  heal: Object.freeze({ frequency: 440, endFrequency: 740, duration: 0.22, type: "sine", volume: 0.38 }),
  death: Object.freeze({ frequency: 190, endFrequency: 55, duration: 0.46, type: "triangle", volume: 0.45 }),
  quest: Object.freeze({ frequency: 587, endFrequency: 880, duration: 0.26, type: "sine", volume: 0.48 }),
  ui: Object.freeze({ frequency: 420, endFrequency: 520, duration: 0.07, type: "sine", volume: 0.2 }),
  click: Object.freeze({ frequency: 420, endFrequency: 340, duration: 0.045, type: "sine", volume: 0.12 }),
  footstep: Object.freeze({ frequency: 92, endFrequency: 48, duration: 0.055, type: "triangle", volume: 0.18 }),
  footstep_grass: Object.freeze({ frequency: 72, endFrequency: 38, duration: 0.075, type: "sine", volume: 0.13 }),
  footstep_dirt: Object.freeze({ frequency: 105, endFrequency: 52, duration: 0.065, type: "triangle", volume: 0.17 }),
  footstep_stone: Object.freeze({ frequency: 155, endFrequency: 78, duration: 0.045, type: "square", volume: 0.12 }),
  footstep_wood: Object.freeze({ frequency: 118, endFrequency: 66, duration: 0.06, type: "triangle", volume: 0.15 })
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
    this.ambientNodes = [];
    this.ambientTimer = null;
    this.ambientMode = "off";
    this.musicTimer = null;
    this.musicRunning = false;
    this.musicPhrase = 0;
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
      if (this.settings.musicEnabled && !this.settings.muted) { this.stopMusic(); this.startMusic(); }
      return this.context.state === "running" || !this.context.state;
    } catch (error) {
      return false;
    }
  }

  startMusic() {
    if (!this.context || !this.music || !this.settings.musicEnabled || this.settings.muted || this.musicRunning) return;
    this.musicRunning = true;
    const schedule = () => {
      if (!this.musicRunning || !this.context || this.context.state !== "running") return;
      this.playMusicPhrase();
      this.musicTimer = setTimeout(schedule, 8000);
    };
    schedule();
  }

  playMusicPhrase() {
    if (!this.context || !this.music || !this.musicRunning) return;
    const notes = [110, 130.81, 146.83, 130.81];
    const base = notes[this.musicPhrase % notes.length];
    this.musicPhrase += 1;
    const now = this.context.currentTime || 0;
    for (const [frequency, offset] of [[base, 0], [base * 1.5, 2.65], [base * 2, 5.3]]) {
      try {
        const oscillator = this.context.createOscillator();
        const envelope = this.context.createGain();
        oscillator.type = "sine";
        oscillator.frequency.value = frequency;
        envelope.gain.setValueAtTime(0.0001, now + offset);
        envelope.gain.linearRampToValueAtTime(0.13, now + offset + 0.8);
        envelope.gain.setTargetAtTime(0.0001, now + offset + 2.1, 0.7);
        oscillator.connect(envelope);
        envelope.connect(this.music);
        oscillator.start(now + offset);
        oscillator.stop(now + offset + 4.5);
        this.musicNodes.push(oscillator);
        oscillator.onended = () => {
          try { oscillator.disconnect(); envelope.disconnect(); } catch (error) {}
          this.musicNodes = this.musicNodes.filter((node) => node !== oscillator);
        };
      } catch (error) {}
    }
  }

  stopMusic() {
    this.musicRunning = false;
    if (this.musicTimer !== null) {
      clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
    for (const oscillator of this.musicNodes) {
      try { oscillator.stop(); } catch (error) {}
      try { oscillator.disconnect(); } catch (error) {}
    }
    this.musicNodes = [];
  }

  stopAmbient() {
    if (this.ambientTimer !== null) { clearTimeout(this.ambientTimer); this.ambientTimer = null; }
    for (const node of this.ambientNodes) {
      try { node.stop?.(); } catch (error) {}
      try { node.disconnect?.(); } catch (error) {}
    }
    this.ambientNodes = [];
    this.ambientMode = "off";
  }

  setAmbient(mode = "day") {
    const nextMode = ["day", "night", "rain"].includes(mode) ? mode : "day";
    if (this.ambientMode === nextMode || !this.context || this.context.state !== "running" || !this.settings.soundEnabled) return;
    this.stopAmbient();
    this.ambientMode = nextMode;
    try {
      const duration = 2;
      const buffer = this.context.createBuffer(1, Math.floor(this.context.sampleRate * duration), this.context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * .22;
      const noise = this.context.createBufferSource();
      noise.buffer = buffer; noise.loop = true;
      const filter = this.context.createBiquadFilter();
      filter.type = nextMode === "rain" ? "lowpass" : "bandpass";
      filter.frequency.value = nextMode === "rain" ? 1050 : 520;
      const gain = this.context.createGain();
      gain.gain.value = nextMode === "rain" ? .20 : nextMode === "night" ? .035 : .018;
      noise.connect(filter); filter.connect(gain); gain.connect(this.sfx); noise.start();
      this.ambientNodes.push(noise, filter, gain);
      if (nextMode === "night") {
        const insect = this.context.createOscillator(), insectGain = this.context.createGain();
        insect.type = "sine"; insect.frequency.value = 470; insectGain.gain.value = .012;
        insect.connect(insectGain); insectGain.connect(this.sfx); insect.start();
        this.ambientNodes.push(insect, insectGain);
      }
      if (nextMode === "day") {
        const chirp = () => {
          if (this.ambientMode !== "day" || !this.context || this.context.state !== "running") return;
          const now = this.context.currentTime;
          try {
            const osc = this.context.createOscillator(), env = this.context.createGain();
            osc.type = "sine"; osc.frequency.setValueAtTime(1500 + Math.random() * 500, now);
            osc.frequency.exponentialRampToValueAtTime(2300 + Math.random() * 700, now + .09);
            env.gain.setValueAtTime(.0001, now); env.gain.linearRampToValueAtTime(.025, now + .025);
            env.gain.exponentialRampToValueAtTime(.0001, now + .16);
            osc.connect(env); env.connect(this.sfx); osc.start(now); osc.stop(now + .18);
            osc.onended = () => { try { osc.disconnect(); env.disconnect(); } catch (error) {} };
          } catch (error) {}
          this.ambientTimer = setTimeout(chirp, 3200 + Math.random() * 4200);
        };
        this.ambientTimer = setTimeout(chirp, 900);
      }
    } catch (error) { this.stopAmbient(); }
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
    this.stopAmbient();
    try { this.context?.close?.(); } catch (error) {}
    this.context = null;
    this.master = this.music = this.sfx = null;
  }
}

export const AUDIO_SOUND_NAMES = Object.freeze(Object.keys(SOUND_PRESETS));
