// Procedural Web Audio API engine (zero external audio files)
// Warm midnight synth pad (Cmaj9 -> Am9 -> Fmaj7 -> G6) + 9 scroll-band SFX

const CHORDS = [
  // Cmaj9: C3, G3, B3, D4, E4
  [130.81, 196.0, 246.94, 293.66, 329.63],
  // Am9: A2, E3, G3, B3, E4
  [110.0, 164.81, 196.0, 246.94, 329.63],
  // Fmaj7: F2, C3, E3, A3, C4
  [87.31, 130.81, 164.81, 220.0, 261.63],
  // G6: G2, D3, E3, B3, D4
  [98.0, 146.83, 164.81, 246.94, 293.66],
];

const CHORD_DURATION = 4.2;
const CHORD_OVERLAP = 1.25;
const GLOBAL_SFX_COOLDOWN_MS = 160;
const BAND_SFX_COOLDOWN_MS = 850;

export class MidnightAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.padGain = null;
    this.padFilter = null;
    this.sfxGain = null;
    this.noiseBuffer = null;

    this.isEnabled = false;
    this.isVisibilityPaused = false;
    this.padTimer = null;
    this.nextChordTime = 0;
    this.chordIndex = 0;
    this.activePadNodes = new Set();

    this.lastGlobalSfxAt = 0;
    this.lastBandSfxAt = new Array(9).fill(0);
    this.onStateChange = null;
  }

  initContext() {
    if (this.ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    this.ctx = new AudioCtx();

    this.compressor = this.ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -14;
    this.compressor.knee.value = 14;
    this.compressor.ratio.value = 4;
    this.compressor.attack.value = 0.004;
    this.compressor.release.value = 0.16;

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0;

    this.padFilter = this.ctx.createBiquadFilter();
    this.padFilter.type = 'lowpass';
    this.padFilter.frequency.value = 700;
    this.padFilter.Q.value = 0.7;

    this.padGain = this.ctx.createGain();
    this.padGain.gain.value = 0.16;

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.72;

    this.padFilter.connect(this.padGain);
    this.padGain.connect(this.masterGain);
    this.sfxGain.connect(this.masterGain);

    this.masterGain.connect(this.compressor);
    this.compressor.connect(this.ctx.destination);

    this.noiseBuffer = this.createNoiseBuffer(1.6);
    return true;
  }

  createNoiseBuffer(durationSeconds) {
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * durationSeconds);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  async toggle() {
    if (this.isEnabled) {
      this.disable();
      return false;
    }
    return this.enable();
  }

  async enable() {
    if (!this.initContext()) return false;
    try {
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
    } catch {
      return false;
    }

    this.isEnabled = true;
    this.isVisibilityPaused = document.hidden;

    if (!this.isVisibilityPaused) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(0.85, now + 0.35);
      this.startPadLoop();
    }

    if (this.onStateChange) this.onStateChange(this.isEnabled);
    return true;
  }

  disable() {
    this.isEnabled = false;
    this.stopPadLoop();

    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.18);
      setTimeout(() => {
        if (!this.isEnabled && this.ctx && this.ctx.state === 'running') {
          this.ctx.suspend().catch(() => {});
        }
      }, 210);
    }

    if (this.onStateChange) this.onStateChange(this.isEnabled);
  }

  handleVisibilityChange() {
    if (!this.ctx || !this.isEnabled) return;

    if (document.hidden) {
      this.isVisibilityPaused = true;
      this.stopPadLoop();
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0, now, 0.05);
      if (this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    } else if (this.isVisibilityPaused) {
      this.isVisibilityPaused = false;
      this.ctx
        .resume()
        .then(() => {
          if (!this.isEnabled || document.hidden) return;
          const now = this.ctx.currentTime;
          this.masterGain.gain.cancelScheduledValues(now);
          this.masterGain.gain.setValueAtTime(0.001, now);
          this.masterGain.gain.linearRampToValueAtTime(0.85, now + 0.45);
          this.startPadLoop();
        })
        .catch(() => {});
    }
  }

  startPadLoop() {
    if (!this.ctx || this.padTimer) return;
    this.nextChordTime = this.ctx.currentTime + 0.04;
    this.scheduleChords();
    this.padTimer = window.setInterval(() => this.scheduleChords(), 350);
  }

  stopPadLoop() {
    if (this.padTimer) {
      window.clearInterval(this.padTimer);
      this.padTimer = null;
    }
    const now = this.ctx ? this.ctx.currentTime : 0;
    for (const entry of this.activePadNodes) {
      try {
        entry.gain.gain.cancelScheduledValues(now);
        entry.gain.gain.setTargetAtTime(0.0001, now, 0.06);
        entry.osc.stop(now + 0.25);
      } catch {
        // Ignore already stopped oscillators
      }
    }
    this.activePadNodes.clear();
  }

  scheduleChords() {
    if (!this.ctx || !this.isEnabled || this.isVisibilityPaused) return;
    const lookahead = 1.6;
    while (this.nextChordTime < this.ctx.currentTime + lookahead) {
      const chord = CHORDS[this.chordIndex % CHORDS.length];
      this.spawnPadChord(chord, this.nextChordTime, CHORD_DURATION + CHORD_OVERLAP);
      this.nextChordTime += CHORD_DURATION;
      this.chordIndex = (this.chordIndex + 1) % CHORDS.length;
    }
  }

  spawnPadChord(freqs, startTime, totalDuration) {
    const attack = 1.25;
    const release = 1.45;
    const voiceAmp = 0.14 / freqs.length;

    freqs.forEach((freq, idx) => {
      // Detuned sine + triangle pair for lush analog warmth
      const pairs = [
        { type: 'sine', ratio: 1.0, weight: 0.68 },
        { type: 'triangle', ratio: idx % 2 === 0 ? 1.0029 : 0.9971, weight: 0.32 },
      ];

      for (const layer of pairs) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = layer.type;
        osc.frequency.setValueAtTime(freq * layer.ratio, startTime);

        const peak = voiceAmp * layer.weight;
        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(peak, startTime + attack);
        gain.gain.setValueAtTime(peak, startTime + Math.max(attack, totalDuration - release));
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + totalDuration);

        osc.connect(gain);
        gain.connect(this.padFilter);

        const entry = { osc, gain };
        this.activePadNodes.add(entry);
        osc.onended = () => {
          this.activePadNodes.delete(entry);
          try {
            osc.disconnect();
            gain.disconnect();
          } catch {
            // Safe cleanup
          }
        };

        osc.start(startTime);
        osc.stop(startTime + totalDuration + 0.05);
      }
    });
  }

  triggerBand(bandIndex) {
    if (!this.isEnabled || this.isVisibilityPaused || !this.ctx) return;
    if (bandIndex < 0 || bandIndex > 8) return;

    const nowMs = performance.now();
    if (nowMs - this.lastGlobalSfxAt < GLOBAL_SFX_COOLDOWN_MS) return;
    if (nowMs - this.lastBandSfxAt[bandIndex] < BAND_SFX_COOLDOWN_MS) return;

    this.lastGlobalSfxAt = nowMs;
    this.lastBandSfxAt[bandIndex] = nowMs;

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    const t = this.ctx.currentTime + 0.015;
    switch (bandIndex) {
      case 0:
        this.playBand1MechanicalChime(t);
        break;
      case 1:
        this.playBand2PaperStopwatch(t);
        break;
      case 2:
        this.playBand3ShieldBoing(t);
        break;
      case 3:
        this.playBand4ThereminGlide(t);
        break;
      case 4:
        this.playBand5KnockPulse(t);
        break;
      case 5:
        this.playBand6MusicBox(t);
        break;
      case 6:
        this.playBand7ChampagneFireworks(t);
        break;
      case 7:
        this.playBand8ArcadeSort(t);
        break;
      case 8:
        this.playBand9PentatonicTree(t);
        break;
      default:
        break;
    }
  }

  playTone(freq, start, duration, { type = 'sine', amp = 0.14, attack = 0.006, endFreq = null } = {}) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(amp, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(start);
    osc.stop(start + duration + 0.03);
  }

  playNoiseBurst(start, duration, { filterType = 'bandpass', freq = 1400, q = 1.2, amp = 0.18, attack = 0.01 } = {}) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, start);
    filter.Q.setValueAtTime(q, start);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(amp, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    src.start(start, Math.random() * 0.4);
    src.stop(start + duration + 0.02);
  }

  // Band 1: crisp mechanical relay click + warm gold bell chime
  playBand1MechanicalChime(t) {
    this.playNoiseBurst(t, 0.024, { filterType: 'highpass', freq: 2400, q: 1.5, amp: 0.2, attack: 0.002 });
    this.playTone(1780, t, 0.035, { type: 'triangle', amp: 0.11, attack: 0.002, endFreq: 920 });

    const bellNotes = [523.25, 659.25, 783.99, 987.77];
    bellNotes.forEach((note, idx) => {
      const onset = t + 0.055 + idx * 0.04;
      this.playTone(note, onset, 0.9, { type: 'sine', amp: 0.11, attack: 0.005 });
      this.playTone(note * 2, onset, 0.42, { type: 'triangle', amp: 0.035, attack: 0.004 });
    });
  }

  // Band 2: lab record paper-rustle burst + ticking lab timer + error buzzer pip
  playBand2PaperStopwatch(t) {
    this.playNoiseBurst(t, 0.19, { filterType: 'bandpass', freq: 1550, q: 1.1, amp: 0.18, attack: 0.025 });
    this.playTone(230, t + 0.03, 0.11, { type: 'sawtooth', amp: 0.045, attack: 0.004, endFreq: 175 });

    // Ticking lab timer double click
    [0.09, 0.23].forEach((offset, i) => {
      const freq = i === 0 ? 2750 : 2250;
      this.playTone(freq, t + offset, 0.025, { type: 'triangle', amp: 0.12, attack: 0.001, endFreq: freq * 0.65 });
      this.playNoiseBurst(t + offset, 0.015, { filterType: 'highpass', freq: 3400, q: 1.4, amp: 0.11, attack: 0.001 });
    });
  }

  // Band 3: playful low-to-high boing tap when shield ring deflects study book
  playBand3ShieldBoing(t) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(165, t);
    osc.frequency.exponentialRampToValueAtTime(540, t + 0.09);
    osc.frequency.exponentialRampToValueAtTime(390, t + 0.24);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.22, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.3);

    this.playTone(780, t + 0.05, 0.16, { type: 'sine', amp: 0.09, attack: 0.004, endFreq: 1040 });
  }

  // Band 4: brief eerie theremin-style vibrato glide
  playBand4ThereminGlide(t) {
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const env = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(670, t);
    osc.frequency.exponentialRampToValueAtTime(295, t + 0.65);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(6.8, t);
    lfoGain.gain.setValueAtTime(24, t);

    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(0.16, t + 0.08);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.68);

    osc.connect(env);
    env.connect(this.sfxGain);

    lfo.start(t);
    osc.start(t);
    lfo.stop(t + 0.7);
    osc.stop(t + 0.7);
  }

  // Band 5: soft hollow wooden knock + rapid double pulse for midnight washroom run
  playBand5KnockPulse(t) {
    // Hollow wooden knock
    this.playTone(195, t, 0.09, { type: 'sine', amp: 0.22, attack: 0.003, endFreq: 118 });
    this.playTone(355, t, 0.055, { type: 'triangle', amp: 0.1, attack: 0.002, endFreq: 250 });
    this.playNoiseBurst(t, 0.03, { filterType: 'bandpass', freq: 520, q: 2.8, amp: 0.14, attack: 0.002 });

    // Rapid heartbeat/footstep double pulse
    this.playTone(86, t + 0.16, 0.09, { type: 'sine', amp: 0.24, attack: 0.005, endFreq: 54 });
    this.playTone(78, t + 0.28, 0.11, { type: 'sine', amp: 0.2, attack: 0.005, endFreq: 48 });
  }

  // Band 6: cheerful three-note music-box chime for birthday candles
  playBand6MusicBox(t) {
    const notes = [783.99, 987.77, 1174.66]; // G5, B5, D6
    notes.forEach((freq, i) => {
      const start = t + i * 0.105;
      this.playTone(freq, start, 0.62, { type: 'sine', amp: 0.14, attack: 0.004 });
      this.playTone(freq * 2, start, 0.28, { type: 'sine', amp: 0.045, attack: 0.003 });
    });
  }

  // Band 7: realistic cork pop + fizzy bubble crackles + soft firework bursts
  playBand7ChampagneFireworks(t) {
    // Cork pop: pitched sine drop + air puff
    this.playTone(460, t, 0.065, { type: 'sine', amp: 0.25, attack: 0.002, endFreq: 88 });
    this.playNoiseBurst(t + 0.01, 0.085, { filterType: 'bandpass', freq: 960, q: 1.5, amp: 0.2, attack: 0.004 });

    // Fizzy high-passed bubble crackles
    for (let i = 0; i < 8; i += 1) {
      const offset = 0.08 + i * 0.052 + Math.random() * 0.025;
      const fizzFreq = 2800 + Math.random() * 2900;
      this.playNoiseBurst(t + offset, 0.028, { filterType: 'highpass', freq: fizzFreq, q: 2.0, amp: 0.08, attack: 0.002 });
      this.playTone(fizzFreq * 0.55, t + offset, 0.025, { type: 'sine', amp: 0.035, attack: 0.002 });
    }

    // Soft firework burst
    this.playTone(115, t + 0.26, 0.34, { type: 'sine', amp: 0.17, attack: 0.008, endFreq: 42 });
    this.playNoiseBurst(t + 0.27, 0.42, { filterType: 'highpass', freq: 2400, q: 0.8, amp: 0.12, attack: 0.02 });
  }

  // Band 8: quick retro arcade blip-cascade as array blocks swap and sort
  playBand8ArcadeSort(t) {
    const notes = [523.25, 587.33, 698.46, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const start = t + idx * 0.058;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, start);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2100, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.085, start + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.075);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(start);
      osc.stop(start + 0.09);
    });
  }

  // Band 9: ascending pentatonic arpeggio chime as binary tree lights up root -> leaves
  playBand9PentatonicTree(t) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1318.51];
    scale.forEach((freq, idx) => {
      const start = t + idx * 0.082;
      this.playTone(freq, start, 1.15, { type: 'sine', amp: 0.12, attack: 0.006 });
      this.playTone(freq * 1.5, start, 0.55, { type: 'triangle', amp: 0.028, attack: 0.005 });
    });
  }
}
