/**
 * Skyline Penthouse — Procedural Web Audio Soundscape & Tactile Foley Engine.
 *
 * 100% Web Audio API synthesis (zero external audio asset dependencies):
 * - Room-aware spatial acoustics across all 17 penthouse & subterranean B1 profiles
 * - Weather-reactive rain wash & open-air droplet patter
 * - Breathing Fmaj9 / Dm11 warm analog pad & elevated airy harmonic halo
 * - Luxury architectural transition cues (brushed-bronze elevator chime, felt stair/walk swells)
 * - Rate-limited soft footsteps & affectionate procedural cues for Kuro and Biscuit
 */

const DEFAULT_ROOM_ID = 'rain_lounge';
const CROSSFADE_TAU = 0.27; // ~0.81s (3 * tau) smooth exponential room transition
const FOOTSTEP_COOLDOWN_MS = 240;

const BASE_PROFILE = {
  rainGain: 0.0,
  rainLP: 1100,
  rainHP: 175,
  patterGain: 0.0,
  breezeGain: 0.0,
  citySubGain: 0.0,
  padGain: 0.0,
  padLP: 360,
  airyGain: 0.0,
  roomToneGain: 0.0,
  telemetryGain: 0.0,
  vinylGain: 0.0,
  spaShimmerGain: 0.0,
  b1HushGain: 0.0,
  b1ComputeGain: 0.0,
  b1ComputeLP: 320,
};

function profile(overrides) {
  return { ...BASE_PROFILE, ...overrides };
}

const ROOM_PROFILES = {
  // Open-air high-altitude terrace: crisp rain patter (~2400Hz), breeze swell, cyberpunk city sub-hum
  glass_balcony: profile({
    rainGain: 0.78,
    rainLP: 2400,
    rainHP: 220,
    patterGain: 0.50,
    breezeGain: 0.36,
    citySubGain: 0.20,
    padGain: 0.03,
    padLP: 340,
  }),

  // Main double-height living spaces: warm muffled rain on thick glass (~1100Hz) + lush Fmaj9/Dm11 pad
  rain_lounge: profile({
    rainGain: 0.64,
    rainLP: 1100,
    rainHP: 175,
    patterGain: 0.10,
    citySubGain: 0.04,
    padGain: 0.24,
    padLP: 370,
    airyGain: 0.03,
    roomToneGain: 0.06,
  }),
  sofa_pit: profile({
    rainGain: 0.60,
    rainLP: 1080,
    rainHP: 170,
    patterGain: 0.08,
    citySubGain: 0.03,
    padGain: 0.26,
    padLP: 355,
    airyGain: 0.02,
    roomToneGain: 0.08,
  }),
  spiral_stair_landing: profile({
    rainGain: 0.58,
    rainLP: 1120,
    rainHP: 180,
    patterGain: 0.09,
    padGain: 0.22,
    padLP: 400,
    airyGain: 0.06,
    roomToneGain: 0.06,
  }),
  mezzanine_balcony: profile({
    rainGain: 0.62,
    rainLP: 1140,
    rainHP: 185,
    patterGain: 0.10,
    padGain: 0.23,
    padLP: 415,
    airyGain: 0.08,
    roomToneGain: 0.05,
  }),

  // Media wall: warm lounge pad + subtle low broadcast telemetry pulse
  media_wall: profile({
    rainGain: 0.42,
    rainLP: 920,
    rainHP: 165,
    patterGain: 0.03,
    padGain: 0.23,
    padLP: 350,
    airyGain: 0.02,
    roomToneGain: 0.08,
    telemetryGain: 0.16,
  }),

  // Reading alcove: cozy muffled rain + ultra-gentle warm vinyl dust crackle
  reading_alcove: profile({
    rainGain: 0.52,
    rainLP: 980,
    rainHP: 165,
    patterGain: 0.06,
    padGain: 0.16,
    padLP: 320,
    roomToneGain: 0.10,
    vinylGain: 0.26,
  }),

  // Intimate hushed interior rooms (~750Hz rain) + soft warm room tone
  kitchen_bar: profile({
    rainGain: 0.36,
    rainLP: 750,
    rainHP: 155,
    padGain: 0.09,
    padLP: 310,
    roomToneGain: 0.20,
  }),
  master_suite: profile({
    rainGain: 0.34,
    rainLP: 750,
    rainHP: 150,
    padGain: 0.08,
    padLP: 295,
    roomToneGain: 0.22,
  }),
  dressing_lounge: profile({
    rainGain: 0.28,
    rainLP: 730,
    rainHP: 150,
    padGain: 0.06,
    padLP: 285,
    roomToneGain: 0.22,
  }),
  night_studio: profile({
    rainGain: 0.35,
    rainLP: 760,
    rainHP: 155,
    padGain: 0.10,
    padLP: 315,
    roomToneGain: 0.21,
  }),
  elevator_foyer: profile({
    rainGain: 0.26,
    rainLP: 740,
    rainHP: 150,
    padGain: 0.05,
    padLP: 280,
    roomToneGain: 0.22,
  }),

  // Spa bath: hushed rain + gentle resonant water shimmer filter
  spa_bath: profile({
    rainGain: 0.32,
    rainLP: 750,
    rainHP: 155,
    padGain: 0.07,
    padLP: 310,
    roomToneGain: 0.16,
    spaShimmerGain: 0.34,
  }),

  // Subterranean B1 level: zero rain, luxury subterranean studio hush + warm low compute pulse
  agent_ops: profile({
    rainLP: 450,
    rainHP: 150,
    b1HushGain: 0.28,
    b1ComputeGain: 0.18,
    b1ComputeLP: 320,
  }),
  b1_holo_room: profile({
    rainLP: 450,
    rainHP: 150,
    airyGain: 0.03,
    b1HushGain: 0.25,
    b1ComputeGain: 0.21,
    b1ComputeLP: 380,
  }),
  b1_server_lounge: profile({
    rainLP: 450,
    rainHP: 150,
    b1HushGain: 0.32,
    b1ComputeGain: 0.22,
    b1ComputeLP: 295,
  }),

  // Architectural dollhouse overview: airy elevated ambient chord bed with faint distant rain
  dollhouse: profile({
    rainGain: 0.22,
    rainLP: 1350,
    rainHP: 310,
    patterGain: 0.04,
    breezeGain: 0.06,
    padGain: 0.22,
    padLP: 580,
    airyGain: 0.22,
  }),
};

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export class PenthouseAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.mixBus = null;
    this.enabled = false;
    this.nodesReady = false;

    this.currentRoomId = DEFAULT_ROOM_ID;
    this.rainIntensity = 1.0;
    this.lastFootstepAt = 0;

    this._appliedRoomId = null;
    this._appliedRainIntensity = null;
    this._layers = null;
    this._buffers = null;
  }

  /**
   * Smoothly transitions an AudioParam without discontinuities or scheduled-value snaps.
   */
  _rampParam(param, target, tau = CROSSFADE_TAU) {
    if (!param || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (typeof param.cancelAndHoldAtTime === 'function') {
      param.cancelAndHoldAtTime(now);
    } else {
      const current = param.value;
      param.cancelScheduledValues(now);
      param.setValueAtTime(current, now);
    }
    param.setTargetAtTime(target, now, tau);
  }

  /**
   * Creates a looping AudioBufferSourceNode from a shared buffer with decorrelated rate/offset.
   */
  _createLoopSource(buffer, playbackRate = 1.0, startOffset = 0) {
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.playbackRate.value = playbackRate;
    const safeOffset = buffer.duration > 0 ? startOffset % buffer.duration : 0;
    src.start(0, safeOffset);
    return src;
  }

  /**
   * Synthesizes reusable stereo buffers for pink noise, balcony raindrop patter, and vinyl dust.
   */
  _buildBuffers() {
    const sr = this.ctx.sampleRate;

    // 1. Decorrelated 4.5s stereo pink noise buffer (Paul Kellet filter)
    const pinkDuration = 4.5;
    const pinkLen = Math.floor(sr * pinkDuration);
    const pinkBuffer = this.ctx.createBuffer(2, pinkLen, sr);
    for (let ch = 0; ch < 2; ch++) {
      const out = pinkBuffer.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < pinkLen; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.046;
        b6 = white * 0.115926;
      }
    }

    // 2. Crisp open-air droplet patter buffer (4.0s stereo micro-droplet envelopes)
    const patterDuration = 4.0;
    const patterLen = Math.floor(sr * patterDuration);
    const patterBuffer = this.ctx.createBuffer(2, patterLen, sr);
    const dropsPerChannel = 310;
    for (let ch = 0; ch < 2; ch++) {
      const out = patterBuffer.getChannelData(ch);
      for (let d = 0; d < dropsPerChannel; d++) {
        const startIdx = Math.floor(Math.random() * patterLen);
        const dropDur = 0.006 + Math.random() * 0.014;
        const dropSamples = Math.floor(sr * dropDur);
        const amp = Math.pow(Math.random(), 2.4) * 0.24;
        const freq = 1500 + Math.random() * 2400;
        const attackSamples = Math.max(1, Math.floor(sr * 0.0012));
        for (let j = 0; j < dropSamples; j++) {
          const idx = (startIdx + j) % patterLen;
          const t = j / sr;
          const att = j < attackSamples ? j / attackSamples : 1.0;
          const dec = Math.exp(-t / (dropDur * 0.34));
          const tex = Math.sin(2 * Math.PI * freq * t) * 0.55 + (Math.random() * 2 - 1) * 0.45;
          out[idx] += amp * att * dec * tex;
        }
      }
    }

    // 3. Ultra-gentle warm vinyl dust crackle buffer (5.0s stereo)
    const vinylDuration = 5.0;
    const vinylLen = Math.floor(sr * vinylDuration);
    const vinylBuffer = this.ctx.createBuffer(2, vinylLen, sr);
    for (let ch = 0; ch < 2; ch++) {
      const out = vinylBuffer.getChannelData(ch);
      // Whisper-quiet warm groove floor
      let lp = 0;
      for (let i = 0; i < vinylLen; i++) {
        const w = (Math.random() * 2 - 1) * 0.0032;
        lp = lp * 0.82 + w * 0.18;
        out[i] = lp;
      }
      // Sparse soft dust micro-specs (heavily biased toward tiny gentle ticks)
      const dustSpecs = 72;
      for (let s = 0; s < dustSpecs; s++) {
        const startIdx = Math.floor(Math.random() * vinylLen);
        const specDur = 0.0008 + Math.random() * 0.0018;
        const specSamples = Math.max(4, Math.floor(sr * specDur));
        const amp = Math.pow(Math.random(), 3.6) * 0.24;
        const resonFreq = 950 + Math.random() * 1450;
        for (let j = 0; j < specSamples; j++) {
          const idx = (startIdx + j) % vinylLen;
          const t = j / sr;
          const env = Math.sin((Math.PI * Math.min(j, 3)) / 3 || 0.35) * Math.exp(-t / (specDur * 0.38));
          out[idx] += amp * env * Math.sin(2 * Math.PI * resonFreq * t + 0.4);
        }
      }
    }

    this._buffers = { pinkBuffer, patterBuffer, vinylBuffer };
  }

  _initGraph() {
    if (this.nodesReady) return true;
    const AudioCtx =
      typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AudioCtx) return false;

    this.ctx = new AudioCtx();
    this._buildBuffers();

    // Master chain with gentle glue compression so overlapping foley + storm surges never clip
    this.mixBus = this.ctx.createGain();
    this.mixBus.gain.value = 1.0;

    const compressor = this.ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 20;
    compressor.ratio.value = 3.0;
    compressor.attack.value = 0.012;
    compressor.release.value = 0.24;

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0;

    this.mixBus.connect(compressor);
    compressor.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    const { pinkBuffer, patterBuffer, vinylBuffer } = this._buffers;
    const initialProfile = ROOM_PROFILES[this.currentRoomId] || ROOM_PROFILES[DEFAULT_ROOM_ID];
    const rainMult = clamp(this.rainIntensity, 0, 2.5);

    // --- 1. Rain wash + open-air droplet patter ---
    const rainSrc = this._createLoopSource(pinkBuffer, 1.0, 0.0);
    const rainLP = this.ctx.createBiquadFilter();
    rainLP.type = 'lowpass';
    rainLP.frequency.value = clamp(initialProfile.rainLP * (0.78 + 0.22 * rainMult), 320, 4800);
    rainLP.Q.value = 0.42;

    const rainHP = this.ctx.createBiquadFilter();
    rainHP.type = 'highpass';
    rainHP.frequency.value = initialProfile.rainHP;
    rainHP.Q.value = 0.5;

    const rainGain = this.ctx.createGain();
    rainGain.gain.value = initialProfile.rainGain * rainMult;

    rainSrc.connect(rainLP);
    rainLP.connect(rainHP);
    rainHP.connect(rainGain);
    rainGain.connect(this.mixBus);

    const patterSrc = this._createLoopSource(patterBuffer, 1.0, 0.3);
    const patterBP = this.ctx.createBiquadFilter();
    patterBP.type = 'bandpass';
    patterBP.frequency.value = 2450;
    patterBP.Q.value = 0.72;

    const patterGain = this.ctx.createGain();
    patterGain.gain.value = initialProfile.patterGain * Math.pow(rainMult, 1.15);

    patterSrc.connect(patterBP);
    patterBP.connect(patterGain);
    patterGain.connect(this.mixBus);

    // --- 2. High-altitude breeze swell + distant cyberpunk city sub-hum ---
    const breezeSrc = this._createLoopSource(pinkBuffer, 0.89, 1.1);
    const breezeBP = this.ctx.createBiquadFilter();
    breezeBP.type = 'bandpass';
    breezeBP.frequency.value = 390;
    breezeBP.Q.value = 1.35;

    const breezeFreqLfo = this.ctx.createOscillator();
    breezeFreqLfo.type = 'sine';
    breezeFreqLfo.frequency.value = 0.085;
    const breezeFreqDepth = this.ctx.createGain();
    breezeFreqDepth.gain.value = 125;
    breezeFreqLfo.connect(breezeFreqDepth);
    breezeFreqDepth.connect(breezeBP.frequency);
    breezeFreqLfo.start();

    const breezeSwell = this.ctx.createGain();
    breezeSwell.gain.value = 0.64;
    const breezeAmpLfo = this.ctx.createOscillator();
    breezeAmpLfo.type = 'sine';
    breezeAmpLfo.frequency.value = 0.055;
    const breezeAmpDepth = this.ctx.createGain();
    breezeAmpDepth.gain.value = 0.32;
    breezeAmpLfo.connect(breezeAmpDepth);
    breezeAmpDepth.connect(breezeSwell.gain);
    breezeAmpLfo.start();

    const breezeGain = this.ctx.createGain();
    breezeGain.gain.value = initialProfile.breezeGain;
    breezeSrc.connect(breezeBP);
    breezeBP.connect(breezeSwell);
    breezeSwell.connect(breezeGain);
    breezeGain.connect(this.mixBus);

    const cityLP = this.ctx.createBiquadFilter();
    cityLP.type = 'lowpass';
    cityLP.frequency.value = 135;
    const citySubGain = this.ctx.createGain();
    citySubGain.gain.value = initialProfile.citySubGain;
    cityLP.connect(citySubGain);
    citySubGain.connect(this.mixBus);

    [
      { freq: 55.0, type: 'sine', gain: 0.44 },
      { freq: 82.41, type: 'sine', gain: 0.28 },
      { freq: 110.22, type: 'triangle', gain: 0.16 },
    ].forEach((v) => {
      const osc = this.ctx.createOscillator();
      osc.type = v.type;
      osc.frequency.value = v.freq;
      const g = this.ctx.createGain();
      g.gain.value = v.gain;
      osc.connect(g);
      g.connect(cityLP);
      osc.start();
    });

    // --- 3. Lush Fmaj9 / Dm11 breathing warm analog pad + elevated airy halo ---
    const padLP = this.ctx.createBiquadFilter();
    padLP.type = 'lowpass';
    padLP.frequency.value = initialProfile.padLP;
    padLP.Q.value = 0.5;

    const padGain = this.ctx.createGain();
    padGain.gain.value = initialProfile.padGain;
    padLP.connect(padGain);
    padGain.connect(this.mixBus);

    // Slow bass cross-breathing LFO between D2 (Dm11) and F2 (Fmaj9)
    const bassBreathLfo = this.ctx.createOscillator();
    bassBreathLfo.type = 'sine';
    bassBreathLfo.frequency.value = 0.034;
    bassBreathLfo.start();

    const dBassOsc = this.ctx.createOscillator();
    dBassOsc.type = 'sine';
    dBassOsc.frequency.value = 73.42; // D2
    const dBassGain = this.ctx.createGain();
    dBassGain.gain.value = 0.22;
    const dBreathDepth = this.ctx.createGain();
    dBreathDepth.gain.value = 0.13;
    bassBreathLfo.connect(dBreathDepth);
    dBreathDepth.connect(dBassGain.gain);
    dBassOsc.connect(dBassGain);
    dBassGain.connect(padLP);
    dBassOsc.start();

    const fBassOsc = this.ctx.createOscillator();
    fBassOsc.type = 'sine';
    fBassOsc.frequency.value = 87.31; // F2
    const fBassGain = this.ctx.createGain();
    fBassGain.gain.value = 0.25;
    const fBreathDepth = this.ctx.createGain();
    fBreathDepth.gain.value = -0.13;
    bassBreathLfo.connect(fBreathDepth);
    fBreathDepth.connect(fBassGain.gain);
    fBassOsc.connect(fBassGain);
    fBassGain.connect(padLP);
    fBassOsc.start();

    // Analog drift LFO for upper chord voices (C3, E3, G3, A3)
    const driftLfo = this.ctx.createOscillator();
    driftLfo.type = 'sine';
    driftLfo.frequency.value = 0.11;
    const driftDepth = this.ctx.createGain();
    driftDepth.gain.value = 3.5;
    driftLfo.connect(driftDepth);
    driftLfo.start();

    [
      { freq: 130.81, type: 'triangle', gain: 0.20, detune: -4.0 }, // C3
      { freq: 164.81, type: 'sine', gain: 0.22, detune: 3.0 },      // E3
      { freq: 196.00, type: 'triangle', gain: 0.17, detune: -3.5 }, // G3
      { freq: 220.00, type: 'sine', gain: 0.18, detune: 4.5 },      // A3
    ].forEach((v) => {
      const osc = this.ctx.createOscillator();
      osc.type = v.type;
      osc.frequency.value = v.freq;
      osc.detune.value = v.detune;
      if (v.type === 'triangle') {
        driftDepth.connect(osc.detune);
      }
      const g = this.ctx.createGain();
      g.gain.value = v.gain;
      osc.connect(g);
      g.connect(padLP);
      osc.start();
    });

    // Elevated airy upper chord bed (prominent in dollhouse, subtle lift on mezzanine/stairs)
    const airyLP = this.ctx.createBiquadFilter();
    airyLP.type = 'lowpass';
    airyLP.frequency.value = 920;
    const airySwell = this.ctx.createGain();
    airySwell.gain.value = 0.78;

    const airyLfo = this.ctx.createOscillator();
    airyLfo.type = 'sine';
    airyLfo.frequency.value = 0.075;
    const airyLfoDepth = this.ctx.createGain();
    airyLfoDepth.gain.value = 0.18;
    airyLfo.connect(airyLfoDepth);
    airyLfoDepth.connect(airySwell.gain);
    airyLfo.start();

    const airyGain = this.ctx.createGain();
    airyGain.gain.value = initialProfile.airyGain;
    airyLP.connect(airySwell);
    airySwell.connect(airyGain);
    airyGain.connect(this.mixBus);

    [
      { freq: 261.63, gain: 0.22, detune: -3 }, // C4
      { freq: 329.63, gain: 0.20, detune: 4 },  // E4
      { freq: 392.00, gain: 0.16, detune: -4 }, // G4
      { freq: 440.00, gain: 0.13, detune: 3 },  // A4
    ].forEach((v) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = v.freq;
      osc.detune.value = v.detune;
      const g = this.ctx.createGain();
      g.gain.value = v.gain;
      osc.connect(g);
      g.connect(airyLP);
      osc.start();
    });

    // --- 4. Intimate soft warm interior room tone ---
    const roomToneGain = this.ctx.createGain();
    roomToneGain.gain.value = initialProfile.roomToneGain;
    roomToneGain.connect(this.mixBus);

    const roomNoiseSrc = this._createLoopSource(pinkBuffer, 0.78, 2.2);
    const roomHP = this.ctx.createBiquadFilter();
    roomHP.type = 'highpass';
    roomHP.frequency.value = 70;
    const roomLP = this.ctx.createBiquadFilter();
    roomLP.type = 'lowpass';
    roomLP.frequency.value = 245;
    const roomAirGain = this.ctx.createGain();
    roomAirGain.gain.value = 0.48;
    roomNoiseSrc.connect(roomHP);
    roomHP.connect(roomLP);
    roomLP.connect(roomAirGain);
    roomAirGain.connect(roomToneGain);

    [
      { freq: 87.31, gain: 0.13 },
      { freq: 130.81, gain: 0.08 },
    ].forEach((v) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = v.freq;
      const g = this.ctx.createGain();
      g.gain.value = v.gain;
      osc.connect(g);
      g.connect(roomToneGain);
      osc.start();
    });

    // --- 5. Broadcast telemetry pulse (media_wall) ---
    const telemetryLP = this.ctx.createBiquadFilter();
    telemetryLP.type = 'lowpass';
    telemetryLP.frequency.value = 430;
    const telemetryVca = this.ctx.createGain();
    telemetryVca.gain.value = 0.40;

    const telemetryPulseLfo = this.ctx.createOscillator();
    telemetryPulseLfo.type = 'sine';
    telemetryPulseLfo.frequency.value = 1.18;
    const telemetryPulseDepth = this.ctx.createGain();
    telemetryPulseDepth.gain.value = 0.34;
    telemetryPulseLfo.connect(telemetryPulseDepth);
    telemetryPulseDepth.connect(telemetryVca.gain);
    telemetryPulseLfo.start();

    const telemetryGain = this.ctx.createGain();
    telemetryGain.gain.value = initialProfile.telemetryGain;
    telemetryLP.connect(telemetryVca);
    telemetryVca.connect(telemetryGain);
    telemetryGain.connect(this.mixBus);

    [
      { freq: 130.81, type: 'sine', gain: 0.28 },
      { freq: 196.00, type: 'triangle', gain: 0.17 },
      { freq: 293.66, type: 'sine', gain: 0.09 },
    ].forEach((v) => {
      const osc = this.ctx.createOscillator();
      osc.type = v.type;
      osc.frequency.value = v.freq;
      const g = this.ctx.createGain();
      g.gain.value = v.gain;
      osc.connect(g);
      g.connect(telemetryLP);
      osc.start();
    });

    // --- 6. Warm vinyl dust crackle (reading_alcove) ---
    const vinylSrc = this._createLoopSource(vinylBuffer, 1.0, 0.0);
    const vinylHP = this.ctx.createBiquadFilter();
    vinylHP.type = 'highpass';
    vinylHP.frequency.value = 430;
    const vinylLP = this.ctx.createBiquadFilter();
    vinylLP.type = 'lowpass';
    vinylLP.frequency.value = 2250;
    vinylLP.Q.value = 0.55;
    const vinylGain = this.ctx.createGain();
    vinylGain.gain.value = initialProfile.vinylGain;

    vinylSrc.connect(vinylHP);
    vinylHP.connect(vinylLP);
    vinylLP.connect(vinylGain);
    vinylGain.connect(this.mixBus);

    // --- 7. Gentle resonant water shimmer filter (spa_bath) ---
    const spaNoiseSrc = this._createLoopSource(pinkBuffer, 0.94, 3.1);
    const spaBP1 = this.ctx.createBiquadFilter();
    spaBP1.type = 'bandpass';
    spaBP1.frequency.value = 500;
    spaBP1.Q.value = 7.0;

    const spaBP2 = this.ctx.createBiquadFilter();
    spaBP2.type = 'bandpass';
    spaBP2.frequency.value = 770;
    spaBP2.Q.value = 7.5;

    const spaLfo1 = this.ctx.createOscillator();
    spaLfo1.type = 'sine';
    spaLfo1.frequency.value = 0.13;
    const spaDepth1 = this.ctx.createGain();
    spaDepth1.gain.value = 115;
    spaLfo1.connect(spaDepth1);
    spaDepth1.connect(spaBP1.frequency);
    spaLfo1.start();

    const spaLfo2 = this.ctx.createOscillator();
    spaLfo2.type = 'sine';
    spaLfo2.frequency.value = 0.19;
    const spaDepth2 = this.ctx.createGain();
    spaDepth2.gain.value = -155;
    spaLfo2.connect(spaDepth2);
    spaDepth2.connect(spaBP2.frequency);
    spaLfo2.start();

    const spaLP = this.ctx.createBiquadFilter();
    spaLP.type = 'lowpass';
    spaLP.frequency.value = 1650;
    const spaShimmerGain = this.ctx.createGain();
    spaShimmerGain.gain.value = initialProfile.spaShimmerGain;

    spaNoiseSrc.connect(spaBP1);
    spaNoiseSrc.connect(spaBP2);
    spaBP1.connect(spaLP);
    spaBP2.connect(spaLP);
    spaLP.connect(spaShimmerGain);
    spaShimmerGain.connect(this.mixBus);

    // --- 8. Subterranean B1 studio hush + subtle warm low harmonic compute pulse ---
    const b1HushGain = this.ctx.createGain();
    b1HushGain.gain.value = initialProfile.b1HushGain;
    b1HushGain.connect(this.mixBus);

    const b1NoiseSrc = this._createLoopSource(pinkBuffer, 0.72, 1.7);
    const b1HP = this.ctx.createBiquadFilter();
    b1HP.type = 'highpass';
    b1HP.frequency.value = 45;
    const b1LP = this.ctx.createBiquadFilter();
    b1LP.type = 'lowpass';
    b1LP.frequency.value = 185;
    const b1AirGain = this.ctx.createGain();
    b1AirGain.gain.value = 0.56;

    b1NoiseSrc.connect(b1HP);
    b1HP.connect(b1LP);
    b1LP.connect(b1AirGain);
    b1AirGain.connect(b1HushGain);

    const b1SubOsc = this.ctx.createOscillator();
    b1SubOsc.type = 'sine';
    b1SubOsc.frequency.value = 55.0; // A1 calm studio room mode
    const b1SubGain = this.ctx.createGain();
    b1SubGain.gain.value = 0.14;
    b1SubOsc.connect(b1SubGain);
    b1SubGain.connect(b1HushGain);
    b1SubOsc.start();

    const b1ComputeLP = this.ctx.createBiquadFilter();
    b1ComputeLP.type = 'lowpass';
    b1ComputeLP.frequency.value = initialProfile.b1ComputeLP;
    const b1ComputeGain = this.ctx.createGain();
    b1ComputeGain.gain.value = initialProfile.b1ComputeGain;
    b1ComputeLP.connect(b1ComputeGain);
    b1ComputeGain.connect(this.mixBus);

    // Steady warm compute fundamentals (D2 + A2)
    [
      { freq: 73.42, gain: 0.26 },
      { freq: 110.00, gain: 0.23 },
    ].forEach((v) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = v.freq;
      const g = this.ctx.createGain();
      g.gain.value = v.gain;
      osc.connect(g);
      g.connect(b1ComputeLP);
      osc.start();
    });

    // Quadrature pulsing compute harmonics (E3 + A3)
    [
      { freq: 164.81, type: 'triangle', base: 0.15, depth: 0.12, rate: 0.48 },
      { freq: 220.00, type: 'sine', base: 0.13, depth: 0.10, rate: 0.74 },
    ].forEach((v) => {
      const osc = this.ctx.createOscillator();
      osc.type = v.type;
      osc.frequency.value = v.freq;
      const vca = this.ctx.createGain();
      vca.gain.value = v.base;
      const lfo = this.ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = v.rate;
      const lfoDepth = this.ctx.createGain();
      lfoDepth.gain.value = v.depth;
      lfo.connect(lfoDepth);
      lfoDepth.connect(vca.gain);
      osc.connect(vca);
      vca.connect(b1ComputeLP);
      lfo.start();
      osc.start();
    });

    this._layers = {
      rainLP,
      rainHP,
      rainGain,
      patterGain,
      breezeGain,
      citySubGain,
      padLP,
      padGain,
      airyGain,
      roomToneGain,
      telemetryGain,
      vinylGain,
      spaShimmerGain,
      b1HushGain,
      b1ComputeLP,
      b1ComputeGain,
    };

    this._appliedRoomId = this.currentRoomId;
    this._appliedRainIntensity = rainMult;
    this.nodesReady = true;
    return true;
  }

  _updateRainTargets(p, tau = CROSSFADE_TAU) {
    if (!this._layers) return;
    const mult = clamp(this.rainIntensity, 0, 2.5);
    const targetRainGain = p.rainGain * mult;
    const targetPatterGain = p.patterGain * Math.pow(mult, 1.15);
    const targetRainLP = clamp(p.rainLP * (0.78 + 0.22 * mult), 320, 4800);

    this._rampParam(this._layers.rainGain.gain, targetRainGain, tau);
    this._rampParam(this._layers.patterGain.gain, targetPatterGain, tau);
    this._rampParam(this._layers.rainLP.frequency, targetRainLP, tau);
    this._rampParam(this._layers.rainHP.frequency, p.rainHP, tau);
    this._appliedRainIntensity = mult;
  }

  _applyRoomTargets(roomId, tau = CROSSFADE_TAU) {
    if (!this._layers) return;
    const p = ROOM_PROFILES[roomId] || ROOM_PROFILES[DEFAULT_ROOM_ID];
    this._updateRainTargets(p, tau);

    this._rampParam(this._layers.breezeGain.gain, p.breezeGain, tau);
    this._rampParam(this._layers.citySubGain.gain, p.citySubGain, tau);
    this._rampParam(this._layers.padLP.frequency, p.padLP, tau);
    this._rampParam(this._layers.padGain.gain, p.padGain, tau);
    this._rampParam(this._layers.airyGain.gain, p.airyGain, tau);
    this._rampParam(this._layers.roomToneGain.gain, p.roomToneGain, tau);
    this._rampParam(this._layers.telemetryGain.gain, p.telemetryGain, tau);
    this._rampParam(this._layers.vinylGain.gain, p.vinylGain, tau);
    this._rampParam(this._layers.spaShimmerGain.gain, p.spaShimmerGain, tau);
    this._rampParam(this._layers.b1HushGain.gain, p.b1HushGain, tau);
    this._rampParam(this._layers.b1ComputeLP.frequency, p.b1ComputeLP, tau);
    this._rampParam(this._layers.b1ComputeGain.gain, p.b1ComputeGain, tau);

    this._appliedRoomId = roomId;
  }

  async toggle() {
    if (!this._initGraph()) return false;
    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch (_) {
        // Ignore resume rejections if blocked by browser gesture policy
      }
    }
    this.enabled = !this.enabled;
    if (this.enabled) {
      this._applyRoomTargets(this.currentRoomId, CROSSFADE_TAU);
      this._rampParam(this.masterGain.gain, 0.46, 0.35);
    } else {
      this._rampParam(this.masterGain.gain, 0.0, 0.30);
    }
    return this.enabled;
  }

  /**
   * Smoothly crossfades room acoustics over ~0.8s across all 17 room profiles.
   */
  setRoomProfile(roomId) {
    const resolvedId = roomId && ROOM_PROFILES[roomId] ? roomId : DEFAULT_ROOM_ID;
    const changed = resolvedId !== this.currentRoomId;
    this.currentRoomId = resolvedId;
    if (!this.nodesReady || !this.ctx) return;
    if (!changed && this._appliedRoomId === resolvedId) return;
    this._applyRoomTargets(resolvedId, CROSSFADE_TAU);
  }

  /**
   * Smoothly scales rain gain & filter brightness when World Broadcast weather changes.
   * Safe no-op if audio is currently off.
   */
  setRainIntensity(mult = 1.0) {
    const num = Number(mult);
    const clamped = Number.isFinite(num) ? clamp(num, 0, 2.5) : 1.0;
    this.rainIntensity = clamped;
    if (!this.enabled || !this.nodesReady || !this.ctx) return;
    if (
      this._appliedRainIntensity !== null &&
      Math.abs(this._appliedRainIntensity - clamped) < 0.005
    ) {
      return;
    }
    const p = ROOM_PROFILES[this.currentRoomId] || ROOM_PROFILES[DEFAULT_ROOM_ID];
    this._updateRainTargets(p, 0.35);
  }

  /**
   * Ultra-subtle low-passed soft thud/step envelope, rate-limited to once per 240ms.
   */
  playFootstep(surface = 'carpet') {
    if (!this.enabled || !this.nodesReady || !this.ctx || this.ctx.state !== 'running') return;

    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastFootstepAt < FOOTSTEP_COOLDOWN_MS) return;
    this.lastFootstepAt = nowMs;

    const kind = String(surface || 'carpet').toLowerCase();
    let startPitch = 104;
    let brushCutoff = 420;
    let thudPeak = 0.082;
    let brushPeak = 0.032;

    if (kind.includes('wood')) {
      startPitch = 122;
      brushCutoff = 660;
      thudPeak = 0.086;
      brushPeak = 0.038;
    } else if (
      kind.includes('stone') ||
      kind.includes('marble') ||
      kind.includes('tile') ||
      kind.includes('glass')
    ) {
      startPitch = 136;
      brushCutoff = 860;
      thudPeak = 0.078;
      brushPeak = 0.042;
    } else if (kind.includes('metal') || kind.includes('b1') || kind.includes('tech')) {
      startPitch = 116;
      brushCutoff = 720;
      thudPeak = 0.080;
      brushPeak = 0.036;
    }

    // Subtle organic humanization per step
    const pitchJitter = 0.94 + Math.random() * 0.12;
    const ampJitter = 0.92 + Math.random() * 0.16;
    const t0 = this.ctx.currentTime;

    // 1. Soft low-end step thud
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startPitch * pitchJitter, t0);
    osc.frequency.exponentialRampToValueAtTime(46 * pitchJitter, t0 + 0.082);

    const thudEnv = this.ctx.createGain();
    thudEnv.gain.setValueAtTime(0.0001, t0);
    thudEnv.gain.linearRampToValueAtTime(thudPeak * ampJitter, t0 + 0.007);
    thudEnv.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.088);
    thudEnv.gain.linearRampToValueAtTime(0.0, t0 + 0.095);

    osc.connect(thudEnv);
    thudEnv.connect(this.mixBus);
    osc.start(t0);
    osc.stop(t0 + 0.105);
    osc.onended = () => {
      thudEnv.disconnect();
    };

    // 2. Soft low-passed sole brush
    if (this._buffers && this._buffers.pinkBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this._buffers.pinkBuffer;
      const offset = Math.random() * Math.max(0.1, this._buffers.pinkBuffer.duration - 0.15);

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(brushCutoff * pitchJitter, t0);
      lp.Q.value = 0.5;

      const brushEnv = this.ctx.createGain();
      brushEnv.gain.setValueAtTime(0.0001, t0);
      brushEnv.gain.linearRampToValueAtTime(brushPeak * ampJitter, t0 + 0.009);
      brushEnv.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.078);
      brushEnv.gain.linearRampToValueAtTime(0.0, t0 + 0.086);

      noise.connect(lp);
      lp.connect(brushEnv);
      brushEnv.connect(this.mixBus);
      noise.start(t0, offset, 0.10);
      noise.onended = () => {
        lp.disconnect();
        brushEnv.disconnect();
      };
    }
  }

  /**
   * Luxury architectural portal transition cue:
   * - 'elevator': brushed-bronze two-note warm bell chime (E5 -> B4)
   * - 'stairs' / 'walk': subtle airy whoosh & felt step swell
   */
  playPortalTransition(kind = 'walk') {
    if (!this.enabled || !this.nodesReady || !this.ctx || this.ctx.state !== 'running') return;

    const mode = String(kind || 'walk').toLowerCase();
    const t0 = this.ctx.currentTime;

    if (mode === 'elevator') {
      const bellLP = this.ctx.createBiquadFilter();
      bellLP.type = 'lowpass';
      bellLP.frequency.setValueAtTime(2350, t0);
      bellLP.connect(this.mixBus);

      const notes = [
        { freq: 659.25, delay: 0.0, peak: 0.105, dur: 1.25 }, // E5
        { freq: 493.88, delay: 0.24, peak: 0.098, dur: 1.45 }, // B4
      ];

      notes.forEach((n, idx) => {
        const start = t0 + n.delay;
        const end = start + n.dur;

        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.0001, start);
        env.gain.linearRampToValueAtTime(n.peak, start + 0.011);
        env.gain.exponentialRampToValueAtTime(0.0001, end - 0.015);
        env.gain.linearRampToValueAtTime(0.0, end);
        env.connect(bellLP);

        // Pure fundamental sine + warm brushed-bronze triangle body + soft octave shimmer
        const partials = [
          { mult: 1.0, type: 'sine', weight: 0.72, detune: 0 },
          { mult: 1.0, type: 'triangle', weight: 0.24, detune: 2.5 },
          { mult: 2.0, type: 'sine', weight: 0.07, detune: -2.0 },
        ];

        partials.forEach((p, pIdx) => {
          const osc = this.ctx.createOscillator();
          osc.type = p.type;
          osc.frequency.setValueAtTime(n.freq * p.mult, start);
          osc.detune.setValueAtTime(p.detune, start);

          const pg = this.ctx.createGain();
          pg.gain.setValueAtTime(p.weight, start);
          if (p.mult > 1.5) {
            pg.gain.exponentialRampToValueAtTime(0.005, start + 0.45);
          }

          osc.connect(pg);
          pg.connect(env);
          osc.start(start);
          osc.stop(end + 0.02);

          if (idx === notes.length - 1 && pIdx === partials.length - 1) {
            osc.onended = () => {
              env.disconnect();
              bellLP.disconnect();
            };
          }
        });
      });
      return;
    }

    // 'stairs' or 'walk': subtle airy whoosh + soft felt step swell
    const isStairs = mode.includes('stair');
    const whooshDur = isStairs ? 0.48 : 0.38;

    if (this._buffers && this._buffers.pinkBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this._buffers.pinkBuffer;
      const offset = Math.random() * Math.max(0.1, this._buffers.pinkBuffer.duration - 0.6);

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 0.85;
      bp.frequency.setValueAtTime(300, t0);
      bp.frequency.exponentialRampToValueAtTime(isStairs ? 820 : 720, t0 + whooshDur * 0.42);
      bp.frequency.exponentialRampToValueAtTime(320, t0 + whooshDur);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(0.072, t0 + whooshDur * 0.38);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + whooshDur - 0.01);
      env.gain.linearRampToValueAtTime(0.0, t0 + whooshDur);

      noise.connect(bp);
      bp.connect(env);
      env.connect(this.mixBus);
      noise.start(t0, offset, whooshDur + 0.03);
      noise.onended = () => {
        bp.disconnect();
        env.disconnect();
      };
    }

    // Soft felt step accent(s)
    const steps = isStairs
      ? [
          { delay: 0.02, f0: 98, f1: 50, peak: 0.070 },
          { delay: 0.17, f0: 112, f1: 56, peak: 0.058 },
        ]
      : [{ delay: 0.03, f0: 96, f1: 48, peak: 0.068 }];

    steps.forEach((s) => {
      const st = t0 + s.delay;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(s.f0, st);
      osc.frequency.exponentialRampToValueAtTime(s.f1, st + 0.11);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, st);
      g.gain.linearRampToValueAtTime(s.peak, st + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, st + 0.115);
      g.gain.linearRampToValueAtTime(0.0, st + 0.125);

      osc.connect(g);
      g.connect(this.mixBus);
      osc.start(st);
      osc.stop(st + 0.135);
      osc.onended = () => {
        g.disconnect();
      };
    });
  }

  /**
   * Procedural pet interaction cues (strictly respects mute when `!this.enabled`):
   * - 'kuro': warm low rhythmic purr FM/AM trill (~26Hz modulated 140Hz hum for 0.9s)
   * - 'biscuit': friendly soft two-syllable warm chime/yip envelope
   */
  playPetCue(petId) {
    if (!this.enabled || !this.nodesReady || !this.ctx || this.ctx.state !== 'running') return;

    const id = String(petId || '').toLowerCase();
    const t0 = this.ctx.currentTime;

    if (id.includes('kuro')) {
      const dur = 0.90;
      const end = t0 + dur;

      const warmLP = this.ctx.createBiquadFilter();
      warmLP.type = 'lowpass';
      warmLP.frequency.setValueAtTime(510, t0);

      // Rhythmic ~26Hz purr AM VCA + overall 0.9s contour envelope
      const amVca = this.ctx.createGain();
      amVca.gain.setValueAtTime(0.56, t0);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(0.145, t0 + 0.13);
      env.gain.setValueAtTime(0.138, t0 + 0.56);
      env.gain.exponentialRampToValueAtTime(0.0001, end - 0.015);
      env.gain.linearRampToValueAtTime(0.0, end);

      warmLP.connect(amVca);
      amVca.connect(env);
      env.connect(this.mixBus);

      // ~26Hz purr motor oscillator driving both FM trill and AM pulse
      const purrLfo = this.ctx.createOscillator();
      purrLfo.type = 'sine';
      purrLfo.frequency.setValueAtTime(25.8, t0);
      purrLfo.frequency.linearRampToValueAtTime(26.8, t0 + 0.38);
      purrLfo.frequency.linearRampToValueAtTime(25.2, end);

      const fmDepth = this.ctx.createGain();
      fmDepth.gain.setValueAtTime(11.5, t0);

      const amDepth = this.ctx.createGain();
      amDepth.gain.setValueAtTime(0.40, t0);

      purrLfo.connect(fmDepth);
      purrLfo.connect(amDepth);
      amDepth.connect(amVca.gain);

      // Warm ~140Hz triangle + sine purr carrier with gentle contented pitch arch
      const carrierTri = this.ctx.createOscillator();
      carrierTri.type = 'triangle';
      carrierTri.frequency.setValueAtTime(138, t0);
      carrierTri.frequency.linearRampToValueAtTime(150, t0 + 0.36);
      carrierTri.frequency.linearRampToValueAtTime(134, end);
      fmDepth.connect(carrierTri.frequency);

      const triGain = this.ctx.createGain();
      triGain.gain.value = 0.65;
      carrierTri.connect(triGain);
      triGain.connect(warmLP);

      // Chest resonance sub-octave (~70Hz)
      const subOsc = this.ctx.createOscillator();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(69, t0);
      subOsc.frequency.linearRampToValueAtTime(75, t0 + 0.36);
      subOsc.frequency.linearRampToValueAtTime(67, end);
      const subGain = this.ctx.createGain();
      subGain.gain.value = 0.35;
      subOsc.connect(subGain);
      subGain.connect(warmLP);

      purrLfo.start(t0);
      carrierTri.start(t0);
      subOsc.start(t0);

      purrLfo.stop(end + 0.02);
      carrierTri.stop(end + 0.02);
      subOsc.stop(end + 0.02);

      carrierTri.onended = () => {
        fmDepth.disconnect();
        amDepth.disconnect();
        warmLP.disconnect();
        amVca.disconnect();
        env.disconnect();
      };
      return;
    }

    // 'biscuit' (and friendly fallback): affectionate soft two-syllable warm chime/yip
    const warmLP = this.ctx.createBiquadFilter();
    warmLP.type = 'lowpass';
    warmLP.frequency.setValueAtTime(2150, t0);
    warmLP.connect(this.mixBus);

    const syllables = [
      { delay: 0.0, dur: 0.125, fStart: 392.0, fPeak: 466.16, fEnd: 455.0, gain: 0.110 },
      { delay: 0.145, dur: 0.220, fStart: 523.25, fPeak: 659.25, fEnd: 622.25, gain: 0.125 },
    ];

    syllables.forEach((syl, idx) => {
      const st = t0 + syl.delay;
      const en = st + syl.dur;

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, st);
      env.gain.linearRampToValueAtTime(syl.gain, st + 0.014);
      env.gain.exponentialRampToValueAtTime(0.0001, en - 0.012);
      env.gain.linearRampToValueAtTime(0.0, en);
      env.connect(warmLP);

      const mainOsc = this.ctx.createOscillator();
      mainOsc.type = 'sine';
      mainOsc.frequency.setValueAtTime(syl.fStart, st);
      mainOsc.frequency.exponentialRampToValueAtTime(syl.fPeak, st + syl.dur * 0.52);
      mainOsc.frequency.exponentialRampToValueAtTime(syl.fEnd, en);

      const bodyOsc = this.ctx.createOscillator();
      bodyOsc.type = 'triangle';
      bodyOsc.frequency.setValueAtTime(syl.fStart, st);
      bodyOsc.frequency.exponentialRampToValueAtTime(syl.fPeak, st + syl.dur * 0.52);
      bodyOsc.frequency.exponentialRampToValueAtTime(syl.fEnd, en);

      const mainGain = this.ctx.createGain();
      mainGain.gain.value = 0.76;
      const bodyGain = this.ctx.createGain();
      bodyGain.gain.value = 0.24;

      mainOsc.connect(mainGain);
      bodyOsc.connect(bodyGain);
      mainGain.connect(env);
      bodyGain.connect(env);

      mainOsc.start(st);
      bodyOsc.start(st);
      mainOsc.stop(en + 0.02);
      bodyOsc.stop(en + 0.02);

      if (idx === syllables.length - 1) {
        mainOsc.onended = () => {
          env.disconnect();
          warmLP.disconnect();
        };
      } else {
        mainOsc.onended = () => {
          env.disconnect();
        };
      }
    });
  }
}
