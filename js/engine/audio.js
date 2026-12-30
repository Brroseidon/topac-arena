// Web Audio API ses ve müzik sentezleyicisi (+ .wav hata durumunda Türkçe prosedürel yedek müzik)
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.masterVolume = 0.85;
    this.musicVolume = 0.32;
    this.sfxVolume = 0.85;
    this.spinVolume = 0.85;
    this.voiceVolume = 0.90;
    this.turkishSpeech = true;
    this.musicBoost = 1.0;

    // Spin hum + low-RPM wobble sputter nodes
    this.spinOsc = null;
    this.spinGain = null;
    this.spinFilter = null;
    this.spinSputterGain = null;
    this.wobbleLfo = null;
    this.wobblePitchGain = null;
    this.wobbleAmpGain = null;
    this.wobbleFilterGain = null;

    // Procedural Turkish music fallback state
    this.musicTimer = null;
    this.fallbackActive = false;
    this.fallbackMode = null;
    this.fallbackStep = 0;
    this.fallbackBus = null;
    this.failedMusicTracks = new Set();
    this._noiseBuf = null;

    this.unlocked = false;
    this.musicTracks = {
      MENU: new Audio('./core_games/Audio/AnaMenu_Bozkir.wav'),
      CITY: new Audio('./core_games/Audio/Sehir_Esinti.wav'),
      BATTLE: new Audio('./core_games/Audio/Arena_Destan.wav'),
    };
    for (const [mode, tr] of Object.entries(this.musicTracks)) {
      tr.loop = true;
      tr.volume = this.masterVolume * this.musicVolume;
      tr.addEventListener('error', () => {
        this._markTrackFailed(mode);
      });
    }
    this.currentMusicMode = null;
  }

  _getMusicGainValue() {
    if (!this.enabled) return 0;
    return Math.max(0, Math.min(1, this.masterVolume * this.musicVolume * this.musicBoost));
  }

  _getNoiseBuffer() {
    if (!this.ctx) return null;
    if (this._noiseBuf && this._noiseBuf.sampleRate === this.ctx.sampleRate) {
      return this._noiseBuf;
    }
    const len = Math.floor(this.ctx.sampleRate * 0.5);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this._noiseBuf = buf;
    return buf;
  }

  _markTrackFailed(mode) {
    if (!mode) return;
    this.failedMusicTracks.add(mode);
    if (this.currentMusicMode === mode && this.enabled && this._getMusicGainValue() > 0.001) {
      this._startFallbackMusic(mode);
    }
  }

  _tryPlayTrack(mode) {
    const tr = this.musicTracks[mode];
    if (!tr || this.failedMusicTracks.has(mode)) {
      if (this.enabled && this._getMusicGainValue() > 0.001) {
        this._startFallbackMusic(mode);
      }
      return;
    }
    if (tr.error) {
      this._markTrackFailed(mode);
      return;
    }
    this._stopFallbackMusic();
    tr.volume = this._getMusicGainValue();
    try {
      const p = tr.play();
      if (p && typeof p.catch === 'function') {
        p.catch((err) => {
          const name = err?.name || '';
          // Autoplay policy or pause interruption does not mean the .wav is broken
          if (name === 'NotAllowedError' || name === 'AbortError') return;
          this._markTrackFailed(mode);
        });
      }
    } catch (err) {
      const name = err?.name || '';
      if (name !== 'NotAllowedError' && name !== 'AbortError') {
        this._markTrackFailed(mode);
      }
    }
  }

  _ensureFallbackBus() {
    if (!this.ctx) return null;
    if (!this.fallbackBus) {
      this.fallbackBus = this.ctx.createGain();
      this.fallbackBus.gain.value = 0;
      this.fallbackBus.connect(this.ctx.destination);
    }
    return this.fallbackBus;
  }

  _playKopuzNote(freq, dur = 0.28, amp = 0.16, t = null) {
    if (!this.ctx || !freq) return;
    const bus = this._ensureFallbackBus();
    if (!bus) return;
    const now = t ?? this.ctx.currentTime;

    const o1 = this.ctx.createOscillator();
    const o2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    o1.type = 'triangle';
    o2.type = 'sawtooth';
    o1.frequency.setValueAtTime(freq, now);
    o2.frequency.setValueAtTime(freq * 1.003, now);

    filter.type = 'lowpass';
    filter.Q.value = 2.4;
    filter.frequency.setValueAtTime(Math.min(3400, freq * 5.2), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(220, freq * 1.6), now + dur);

    const o2Mix = this.ctx.createGain();
    o2Mix.gain.value = 0.28;

    g.gain.setValueAtTime(0.0008, now);
    g.gain.linearRampToValueAtTime(amp, now + 0.007);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);

    o1.connect(filter);
    o2.connect(o2Mix);
    o2Mix.connect(filter);
    filter.connect(g);
    g.connect(bus);

    o1.start(now);
    o2.start(now);
    o1.stop(now + dur + 0.03);
    o2.stop(now + dur + 0.03);
  }

  _playDavulHit(kind = 'dum', amp = 0.22, t = null) {
    if (!this.ctx) return;
    const bus = this._ensureFallbackBus();
    if (!bus) return;
    const now = t ?? this.ctx.currentTime;

    if (kind === 'dum') {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(118, now);
      o.frequency.exponentialRampToValueAtTime(48, now + 0.16);
      g.gain.setValueAtTime(amp, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      o.connect(g);
      g.connect(bus);
      o.start(now);
      o.stop(now + 0.24);
    } else {
      const buf = this._getNoiseBuffer();
      if (!buf) return;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = kind === 'tek' ? 1950 : 1200;
      filter.Q.value = kind === 'tek' ? 2.1 : 1.3;
      const g = this.ctx.createGain();
      const dur = kind === 'tek' ? 0.075 : 0.05;
      g.gain.setValueAtTime(amp * (kind === 'tek' ? 0.72 : 0.42), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(bus);
      src.start(now);
      src.stop(now + dur + 0.01);
    }
  }

  _startFallbackMusic(mode = 'MENU') {
    if (!this.enabled || !this.ctx) return;
    if (this.fallbackActive && this.fallbackMode === mode && this.musicTimer) return;
    this._stopFallbackMusic();

    const bus = this._ensureFallbackBus();
    if (!bus) return;
    bus.gain.setTargetAtTime(this._getMusicGainValue(), this.ctx.currentTime, 0.06);

    // Frequencies in D Hicaz (D3, Eb3, F#3, G3, A3, Bb3, C#4, D4, Eb4, F#4) & A pentatonic
    const patterns = {
      MENU: {
        stepMs: 320,
        // 16-step meditative bozkır Hicaz loop
        melody: [293.66, 0, 369.99, 0, 392.00, 369.99, 311.13, 0, 293.66, 0, 440.00, 0, 466.16, 440.00, 369.99, 311.13],
        drone: [146.83, 0, 0, 0, 0, 0, 0, 0, 146.83, 0, 0, 0, 220.00, 0, 0, 0],
        perc: ['dum', '', '', 'tek', '', '', 'dum', '', '', '', 'tek', '', '', 'ka', '', ''],
        noteDur: 0.48,
        melAmp: 0.14,
      },
      CITY: {
        stepMs: 275,
        // Breezy Anatolian pentatonic + subtle Hicaz turn
        melody: [220.00, 0, 261.63, 293.66, 329.63, 0, 293.66, 261.63, 220.00, 0, 392.00, 329.63, 293.66, 0, 261.63, 0],
        drone: [110.00, 0, 0, 0, 164.81, 0, 0, 0, 110.00, 0, 0, 0, 146.83, 0, 0, 0],
        perc: ['dum', '', 'ka', 'tek', '', 'ka', 'dum', '', '', 'ka', 'tek', '', 'dum', '', 'tek', ''],
        noteDur: 0.34,
        melAmp: 0.13,
      },
      BATTLE: {
        stepMs: 195,
        // Driving 9/8 Aksak-inspired Turkish Hicaz battle motif (18 steps = 2 bars of 9)
        melody: [
          293.66, 293.66, 311.13, 369.99, 392.00, 369.99, 440.00, 466.16, 440.00,
          587.33, 554.37, 466.16, 440.00, 392.00, 369.99, 311.13, 369.99, 293.66,
        ],
        drone: [
          146.83, 0, 0, 146.83, 0, 146.83, 0, 220.00, 0,
          146.83, 0, 0, 146.83, 0, 164.81, 0, 146.83, 0,
        ],
        perc: [
          'dum', '', 'tek', 'dum', '', 'tek', 'dum', 'ka', 'tek',
          'dum', 'ka', 'tek', 'dum', '', 'tek', 'dum', 'tek', 'ka',
        ],
        noteDur: 0.24,
        melAmp: 0.15,
      },
    };

    const pat = patterns[mode] || patterns.MENU;
    this.fallbackActive = true;
    this.fallbackMode = mode;
    this.fallbackStep = 0;

    const tick = () => {
      if (!this.enabled || !this.ctx || !this.fallbackActive || this.fallbackMode !== mode) return;
      if (this.ctx.state === 'suspended') return;
      const i = this.fallbackStep % pat.melody.length;
      const t = this.ctx.currentTime + 0.01;
      const mel = pat.melody[i];
      const dr = pat.drone[i];
      const pr = pat.perc[i];

      if (dr) this._playKopuzNote(dr, pat.noteDur * 1.65, pat.melAmp * 0.65, t);
      if (mel) this._playKopuzNote(mel, pat.noteDur, pat.melAmp, t);
      if (pr) this._playDavulHit(pr, mode === 'BATTLE' ? 0.26 : 0.17, t);

      this.fallbackStep = (this.fallbackStep + 1) % pat.melody.length;
    };

    tick();
    this.musicTimer = setInterval(tick, pat.stepMs);
  }

  _stopFallbackMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.fallbackActive = false;
    this.fallbackMode = null;
    if (this.fallbackBus && this.ctx) {
      this.fallbackBus.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
    }
  }

  applySettings(settings) {
    if (!settings) return;
    this.enabled = settings.masterEnabled !== false;
    this.masterVolume = Math.max(0, Math.min(1, Number(settings.masterVolume ?? 0.85)));
    this.musicVolume = Math.max(0, Math.min(1, Number(settings.musicVolume ?? 0.32)));
    this.sfxVolume = Math.max(0, Math.min(1, Number(settings.sfxVolume ?? 0.85)));
    this.spinVolume = Math.max(0, Math.min(1, Number(settings.spinVolume ?? 0.85)));
    this.voiceVolume = Math.max(0, Math.min(1, Number(settings.voiceVolume ?? 0.90)));
    this.turkishSpeech = settings.turkishSpeech !== false;

    const musicVol = this._getMusicGainValue();
    for (const [k, tr] of Object.entries(this.musicTracks)) {
      tr.volume = musicVol;
      if (!this.enabled || musicVol <= 0.001) {
        tr.pause();
      } else if (k === this.currentMusicMode && tr.paused) {
        this._tryPlayTrack(k);
      }
    }
    if (this.fallbackBus && this.ctx) {
      this.fallbackBus.gain.setTargetAtTime(this.fallbackActive ? musicVol : 0, this.ctx.currentTime, 0.05);
    }
    if (!this.enabled || musicVol <= 0.001) {
      this._stopFallbackMusic();
    } else if (this.currentMusicMode && this.failedMusicTracks.has(this.currentMusicMode) && !this.fallbackActive) {
      this._startFallbackMusic(this.currentMusicMode);
    }
    if (!this.enabled && this.spinGain && this.ctx) {
      this.spinGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
    }
  }

  unlock() {
    if (!this.unlocked) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        if (this.ctx.state === 'suspended') this.ctx.resume();
        this.unlocked = true;
      } catch (e) {
        this.enabled = false;
        return;
      }
    } else if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.enabled && this.currentMusicMode && this._getMusicGainValue() > 0.001) {
      if (this.failedMusicTracks.has(this.currentMusicMode)) {
        this._startFallbackMusic(this.currentMusicMode);
      } else if (this.musicTracks[this.currentMusicMode]?.paused) {
        this._tryPlayTrack(this.currentMusicMode);
      }
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    if (!this.enabled) {
      this.stopSpinHum();
      this.stopAmbient();
    }
    return this.enabled;
  }

  startSpinHum() {
    if (!this.enabled || !this.ctx || this.spinOsc) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const sputterGain = this.ctx.createGain();
    const gain = this.ctx.createGain();

    // Wobble LFO for realistic low-RPM dying-spin pitch flutter & sputter
    const lfo = this.ctx.createOscillator();
    const wobblePitchGain = this.ctx.createGain();
    const wobbleAmpGain = this.ctx.createGain();
    const wobbleFilterGain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.value = 110;
    filter.type = 'bandpass';
    filter.frequency.value = 420;
    filter.Q.value = 2.5;
    sputterGain.gain.value = 1.0;
    gain.gain.value = 0.0;

    lfo.type = 'sine';
    lfo.frequency.value = 7.5;
    wobblePitchGain.gain.value = 0.0;
    wobbleAmpGain.gain.value = 0.0;
    wobbleFilterGain.gain.value = 0.0;

    osc.connect(filter);
    filter.connect(sputterGain);
    sputterGain.connect(gain);
    gain.connect(this.ctx.destination);

    lfo.connect(wobblePitchGain);
    wobblePitchGain.connect(osc.frequency);
    lfo.connect(wobbleAmpGain);
    wobbleAmpGain.connect(sputterGain.gain);
    lfo.connect(wobbleFilterGain);
    wobbleFilterGain.connect(filter.frequency);

    osc.start();
    lfo.start();

    this.spinOsc = osc;
    this.spinFilter = filter;
    this.spinSputterGain = sputterGain;
    this.spinGain = gain;
    this.wobbleLfo = lfo;
    this.wobblePitchGain = wobblePitchGain;
    this.wobbleAmpGain = wobbleAmpGain;
    this.wobbleFilterGain = wobbleFilterGain;
  }

  updateSpinHum(rpmRatio, speedRatio = 0) {
    if (!this.spinOsc || !this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const r = Math.max(0, Math.min(1.4, rpmRatio));
    const sp = Math.max(0, Math.min(1.2, speedRatio));

    // Speeding up dramatically raises pitch & loudness; slowing down drags low!
    const lowRpmThreshold = 0.28;
    const isDying = r < lowRpmThreshold && r > 0.001;
    const wobbleAmt = isDying ? Math.min(1, (lowRpmThreshold - r) / 0.24) : 0;

    const targetFreq = Math.max(42, 75 + r * 145 + sp * 115 - wobbleAmt * 16);
    const targetFilter = Math.max(170, 250 + r * 680 + sp * 620 - wobbleAmt * 55);
    const targetQ = 2.5 + wobbleAmt * 2.1;
    const baseGain = r <= 0.001 ? 0 : (0.012 + r * 0.03 + sp * 0.025 + wobbleAmt * 0.006);
    const targetGain = baseGain * this.masterVolume * this.spinVolume;

    this.spinOsc.frequency.setTargetAtTime(targetFreq, now, 0.04);
    this.spinFilter.frequency.setTargetAtTime(targetFilter, now, 0.04);
    this.spinFilter.Q.setTargetAtTime(targetQ, now, 0.05);
    this.spinGain.gain.setTargetAtTime(targetGain, now, 0.04);

    // Classic Beyblade dying-spin wobble sputter & rhythmic pitch flutter
    if (this.wobbleLfo && this.wobblePitchGain && this.wobbleAmpGain && this.wobbleFilterGain) {
      // Fast rattle as it starts wobbling (~10.5 Hz) slowing into heavy thump-flutter (~5 Hz)
      const lfoHz = 5.0 + (1 - wobbleAmt) * 5.5;
      this.wobbleLfo.frequency.setTargetAtTime(lfoHz, now, 0.06);
      this.wobblePitchGain.gain.setTargetAtTime(wobbleAmt * (18 + r * 55), now, 0.05);
      this.wobbleAmpGain.gain.setTargetAtTime(wobbleAmt * 0.44, now, 0.05);
      this.wobbleFilterGain.gain.setTargetAtTime(wobbleAmt * 155, now, 0.05);
    }
  }

  playVoiceShout(voicePack, actionKey = 'launch') {
    const line = voicePack?.lines?.[actionKey];
    if (this.enabled && this.ctx && voicePack) {
      const t = this.ctx.currentTime;
      const base = voicePack.baseFreq || 210;
      const isUlt = actionKey === 'r';
      const dur = isUlt ? 0.55 : actionKey === 'launch' ? 0.34 : 0.18;
      const o = this.ctx.createOscillator();
      const f = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(base, t);
      o.frequency.exponentialRampToValueAtTime(base * (isUlt ? 1.55 : 1.28), t + dur * 0.45);
      o.frequency.exponentialRampToValueAtTime(base * 0.92, t + dur);
      f.type = 'bandpass';
      f.frequency.setValueAtTime(base * 3.1, t);
      f.Q.value = 2.8;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime((isUlt ? 0.11 : 0.065) * this.masterVolume * this.voiceVolume, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(f); f.connect(g); g.connect(this.ctx.destination);
      o.start(t); o.stop(t + dur + 0.02);
    }
    // Gerçek Türkçe Web Speech API seslendirme
    if (this.enabled && this.turkishSpeech && line && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(line);
        utt.lang = 'tr-TR';
        const voices = window.speechSynthesis.getVoices?.() || [];
        const trVoice = voices.find(v => (v.lang || '').toLowerCase().startsWith('tr'));
        if (trVoice) utt.voice = trVoice;
        const base = voicePack?.baseFreq || 210;
        utt.pitch = Math.max(0.75, Math.min(1.35, base / 210));
        utt.rate = actionKey === 'r' ? 1.08 : 1.18;
        utt.volume = Math.max(0, Math.min(1, this.masterVolume * this.voiceVolume));
        window.speechSynthesis.speak(utt);
      } catch (e) {}
    }
    return line || '';
  }

  playMusic(mode = 'MENU') {
    if (this.currentMusicMode === mode) {
      if (this.enabled && this._getMusicGainValue() > 0.001) {
        if (this.failedMusicTracks.has(mode) && !this.fallbackActive) {
          this._startFallbackMusic(mode);
        } else if (!this.failedMusicTracks.has(mode) && this.musicTracks[mode]?.paused) {
          this._tryPlayTrack(mode);
        }
      }
      return;
    }
    this.currentMusicMode = mode;
    for (const [k, tr] of Object.entries(this.musicTracks)) {
      if (k !== mode) tr.pause();
    }
    if (this.enabled && this._getMusicGainValue() > 0.001) {
      this._tryPlayTrack(mode);
    } else {
      this._stopFallbackMusic();
    }
  }

  stopSpinHum() {
    const nodes = [
      this.spinOsc,
      this.wobbleLfo,
      this.spinFilter,
      this.spinSputterGain,
      this.spinGain,
      this.wobblePitchGain,
      this.wobbleAmpGain,
      this.wobbleFilterGain,
    ];
    for (const n of nodes) {
      if (!n) continue;
      try { if (typeof n.stop === 'function') n.stop(); } catch (e) {}
      try { n.disconnect(); } catch (e) {}
    }
    this.spinOsc = null;
    this.spinGain = null;
    this.spinFilter = null;
    this.spinSputterGain = null;
    this.wobbleLfo = null;
    this.wobblePitchGain = null;
    this.wobbleAmpGain = null;
    this.wobbleFilterGain = null;
  }

  playClash(intensity = 0.6, combo = 1) {
    if (!this.enabled || !this.ctx) return;
    const t = this.ctx.currentTime;
    const vol = Math.min(0.28, 0.06 + intensity * 0.22) * this.masterVolume * this.sfxVolume;

    // Metallic ring (pitch climbs with Clash Combo!)
    const o1 = this.ctx.createOscillator();
    const o2 = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o1.type = 'triangle';
    o2.type = 'square';
    const comboBoost = 1 + Math.min(8, Math.max(0, combo - 1)) * 0.06;
    const base = (620 + Math.random() * 240) * comboBoost;
    o1.frequency.setValueAtTime(base, t);
    o1.frequency.exponentialRampToValueAtTime(base * 0.42, t + 0.16);
    o2.frequency.setValueAtTime(base * 1.49, t);
    o2.frequency.exponentialRampToValueAtTime(base * 0.71, t + 0.12);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
    o1.connect(g); o2.connect(g); g.connect(this.ctx.destination);
    o1.start(t); o2.start(t); o1.stop(t + 0.2); o2.stop(t + 0.2);
  }

  playDash() {
    if (!this.enabled || !this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(180, t);
    o.frequency.exponentialRampToValueAtTime(640, t + 0.09);
    o.frequency.exponentialRampToValueAtTime(120, t + 0.22);
    g.gain.setValueAtTime(0.14 * this.masterVolume * this.sfxVolume, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    o.connect(g); g.connect(this.ctx.destination);
    o.start(t); o.stop(t + 0.25);
  }

  playJump() {
    if (!this.enabled || !this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(220, t);
    o.frequency.exponentialRampToValueAtTime(520, t + 0.16);
    g.gain.setValueAtTime(0.12 * this.masterVolume * this.sfxVolume, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    o.connect(g); g.connect(this.ctx.destination);
    o.start(t); o.stop(t + 0.19);
  }

  playBeep(pitch = 440, dur = 0.12) {
    if (!this.enabled || !this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(pitch, t);
    g.gain.setValueAtTime(0.12 * this.masterVolume * this.sfxVolume, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.ctx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }

  playLaunch() {
    if (!this.enabled || !this.ctx) return;
    const t = this.ctx.currentTime;
    const scale = this.masterVolume * this.sfxVolume;

    // 1. Rapid toothed ripcord zip click burst (accelerating plastic gear teeth)
    const noiseBuf = this._getNoiseBuffer();
    const teeth = 15;
    let cursor = t;
    for (let i = 0; i < teeth; i++) {
      const p = i / (teeth - 1);
      const tickDur = 0.0065;
      if (noiseBuf) {
        const src = this.ctx.createBufferSource();
        src.buffer = noiseBuf;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(950 + p * 2200, cursor);
        bp.Q.value = 3.2;
        const tg = this.ctx.createGain();
        tg.gain.setValueAtTime((0.09 + p * 0.12) * scale, cursor);
        tg.gain.exponentialRampToValueAtTime(0.001, cursor + tickDur);
        src.connect(bp);
        bp.connect(tg);
        tg.connect(this.ctx.destination);
        src.start(cursor, (i * 0.017) % 0.35, tickDur + 0.004);
      }
      const tickOsc = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      tickOsc.type = 'square';
      tickOsc.frequency.setValueAtTime(720 + p * 1450, cursor);
      og.gain.setValueAtTime((0.032 + p * 0.025) * scale, cursor);
      og.gain.exponentialRampToValueAtTime(0.001, cursor + 0.0045);
      tickOsc.connect(og);
      og.connect(this.ctx.destination);
      tickOsc.start(cursor);
      tickOsc.stop(cursor + 0.006);

      cursor += 0.0135 - p * 0.006; // Accelerates from ~13.5ms to ~7.5ms spacing
    }

    // 2. Rising turbine whine immediately following/overlapping the end of the ripcord pull
    const whineStart = t + 0.085;
    const o = this.ctx.createOscillator();
    const o2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    o.type = 'sawtooth';
    o.frequency.setValueAtTime(155, whineStart);
    o.frequency.exponentialRampToValueAtTime(1380, whineStart + 0.31);

    o2.type = 'triangle';
    o2.frequency.setValueAtTime(310, whineStart);
    o2.frequency.exponentialRampToValueAtTime(2150, whineStart + 0.31);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, whineStart);
    filter.frequency.exponentialRampToValueAtTime(2600, whineStart + 0.3);
    filter.Q.value = 1.6;

    const o2Mix = this.ctx.createGain();
    o2Mix.gain.value = 0.45;

    g.gain.setValueAtTime(0.001, whineStart);
    g.gain.linearRampToValueAtTime(0.16 * scale, whineStart + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, whineStart + 0.42);

    o.connect(filter);
    o2.connect(o2Mix);
    o2Mix.connect(filter);
    filter.connect(g);
    g.connect(this.ctx.destination);
    o.start(whineStart);
    o2.start(whineStart);
    o.stop(whineStart + 0.44);
    o2.stop(whineStart + 0.44);

    // 3. Crisp stadium drop punch
    const dropT = cursor + 0.015;
    const punch = this.ctx.createOscillator();
    const pg = this.ctx.createGain();
    punch.type = 'sine';
    punch.frequency.setValueAtTime(190, dropT);
    punch.frequency.exponentialRampToValueAtTime(62, dropT + 0.11);
    pg.gain.setValueAtTime(0.14 * scale, dropT);
    pg.gain.exponentialRampToValueAtTime(0.001, dropT + 0.13);
    punch.connect(pg);
    pg.connect(this.ctx.destination);
    punch.start(dropT);
    punch.stop(dropT + 0.14);
  }

  playKoExplosion() {
    if (!this.enabled || !this.ctx) return;
    const t = this.ctx.currentTime;
    const scale = this.masterVolume * this.sfxVolume;

    // Shared stadium echo bus (damped hollow arena bowl decay)
    const echoIn = this.ctx.createGain();
    const delay = this.ctx.createDelay(0.6);
    const feedback = this.ctx.createGain();
    const echoFilter = this.ctx.createBiquadFilter();
    const echoOut = this.ctx.createGain();

    delay.delayTime.value = 0.17;
    feedback.gain.value = 0.40;
    echoFilter.type = 'lowpass';
    echoFilter.frequency.value = 1450;
    echoOut.gain.value = 0.48;

    echoIn.connect(this.ctx.destination);
    echoIn.connect(delay);
    delay.connect(echoFilter);
    echoFilter.connect(feedback);
    feedback.connect(delay);
    echoFilter.connect(echoOut);
    echoOut.connect(this.ctx.destination);

    // 1. Deep sub-bass thump
    const sub = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(138, t);
    sub.frequency.exponentialRampToValueAtTime(30, t + 0.54);
    subG.gain.setValueAtTime(0.32 * scale, t);
    subG.gain.exponentialRampToValueAtTime(0.001, t + 0.62);
    sub.connect(subG);
    subG.connect(this.ctx.destination);
    sub.start(t);
    sub.stop(t + 0.64);

    // 2. Shockwave blast noise burst
    const len = Math.floor(this.ctx.sampleRate * 0.72);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.35);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2800, t);
    lp.frequency.exponentialRampToValueAtTime(180, t + 0.65);
    const nG = this.ctx.createGain();
    nG.gain.setValueAtTime(0.24 * scale, t);
    nG.gain.exponentialRampToValueAtTime(0.001, t + 0.72);
    noise.connect(lp);
    lp.connect(nG);
    nG.connect(echoIn);
    noise.start(t);

    // 3. Layered metallic clang burst
    const metalFreqs = [
      { f: 312, end: 118, type: 'sawtooth', amp: 0.11, dur: 0.42 },
      { f: 494, end: 220, type: 'square', amp: 0.085, dur: 0.36 },
      { f: 748, end: 365, type: 'triangle', amp: 0.095, dur: 0.46 },
      { f: 1480, end: 640, type: 'sine', amp: 0.075, dur: 0.52 },
    ];
    for (const m of metalFreqs) {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = m.type;
      o.frequency.setValueAtTime(m.f, t);
      o.frequency.exponentialRampToValueAtTime(m.end, t + m.dur);
      g.gain.setValueAtTime(m.amp * scale, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + m.dur);
      o.connect(g);
      g.connect(echoIn);
      o.start(t);
      o.stop(t + m.dur + 0.03);
    }

    // Cleanup echo bus after stadium tail decays
    setTimeout(() => {
      for (const n of [echoIn, delay, feedback, echoFilter, echoOut]) {
        try { n.disconnect(); } catch (e) {}
      }
    }, 2200);
  }

  playSkill(spiritId = 'bozkurt', isUlt = false) {
    if (!this.enabled || !this.ctx) return;
    const t = this.ctx.currentTime;
    const chordMap = {
      bozkurt: [220, 330, 440],
      tulpar: [330, 495, 660],
      umay: [261, 392, 523],
      sahmeran: [196, 294, 370],
      tepegoz: [98, 147, 196],
      ulgen: [440, 659, 880],
      erlik: [82, 110, 155],
      kayra: [293, 440, 587, 880],
    };
    const freqs = chordMap[spiritId] || [220, 330, 440];
    const dur = isUlt ? 0.9 : 0.32;
    for (const f of freqs) {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = spiritId === 'erlik' || spiritId === 'tepegoz' ? 'sawtooth' : 'triangle';
      o.frequency.setValueAtTime(f, t);
      o.frequency.exponentialRampToValueAtTime(isUlt ? f * 1.18 : f * 0.88, t + dur);
      g.gain.setValueAtTime((isUlt ? 0.09 : 0.06) * this.masterVolume * this.sfxVolume, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(this.ctx.destination);
      o.start(t); o.stop(t + dur + 0.04);
    }
  }

  playUiClick() {
    if (!this.enabled || !this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(680, t);
    o.frequency.exponentialRampToValueAtTime(980, t + 0.045);
    g.gain.setValueAtTime(0.055 * this.masterVolume * this.sfxVolume, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
    o.connect(g); g.connect(this.ctx.destination);
    o.start(t); o.stop(t + 0.06);
  }

  playSpiritReady() {
    if (!this.enabled || !this.ctx) return;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, i) => {
      setTimeout(() => this.playBeep(n, 0.18), i * 65);
    });
  }

  setMusicBoost(active = false) {
    this.musicBoost = active ? 1.38 : 1.0;
    const vol = this._getMusicGainValue();
    for (const tr of Object.values(this.musicTracks || {})) {
      tr.volume = vol;
    }
    if (this.fallbackBus && this.ctx && this.fallbackActive) {
      this.fallbackBus.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.06);
    }
  }

  playVictory() {
    if (!this.enabled || !this.ctx) return;
    const notes = [293.66, 369.99, 440, 587.33];
    notes.forEach((n, i) => {
      setTimeout(() => this.playBeep(n, 0.25), i * 110);
    });
  }

  playSandScrape(intensity = 0.5) {
    if (!this.enabled || !this.ctx) return;
    const len = Math.floor(this.ctx.sampleRate * 0.14);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800 + Math.random() * 800;
    filter.Q.value = 1.4;
    const g = this.ctx.createGain();
    g.gain.value = (0.03 + intensity * 0.05) * this.masterVolume * this.sfxVolume;
    src.connect(filter); filter.connect(g); g.connect(this.ctx.destination);
    src.start();
  }

  playWaterSplash(intensity = 0.6) {
    if (!this.enabled || !this.ctx) return;
    const len = Math.floor(this.ctx.sampleRate * 0.18);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 950;
    const g = this.ctx.createGain();
    g.gain.value = (0.045 + intensity * 0.08) * this.masterVolume * this.sfxVolume;
    src.connect(filter); filter.connect(g); g.connect(this.ctx.destination);
    src.start();
  }

  stopAmbient() {
    this._stopFallbackMusic();
    for (const tr of Object.values(this.musicTracks || {})) {
      tr.pause();
    }
  }

  startAmbient() {
    if (this.enabled && this.currentMusicMode && this._getMusicGainValue() > 0.001) {
      this._tryPlayTrack(this.currentMusicMode);
    }
  }
}
