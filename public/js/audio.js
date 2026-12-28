/**
 * Procedural Web Audio ambience: soft rain on high-rise glass + warm muted chord bed.
 */
export class PenthouseAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.enabled = false;
    this.nodesReady = false;
  }

  _initGraph() {
    if (this.nodesReady) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0001;
    this.masterGain.connect(this.ctx.destination);

    // Filtered pink-ish rain noise buffer
    const duration = 4;
    const sampleRate = this.ctx.sampleRate;
    const buffer = this.ctx.createBuffer(2, sampleRate * duration, sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const out = buffer.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < out.length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
        b6 = white * 0.115926;
      }
    }

    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = buffer;
    rainSrc.loop = true;

    const rainLP = this.ctx.createBiquadFilter();
    rainLP.type = 'lowpass';
    rainLP.frequency.value = 1150;
    rainLP.Q.value = 0.4;

    const rainHP = this.ctx.createBiquadFilter();
    rainHP.type = 'highpass';
    rainHP.frequency.value = 180;

    const rainGain = this.ctx.createGain();
    rainGain.gain.value = 0.65;

    rainSrc.connect(rainLP);
    rainLP.connect(rainHP);
    rainHP.connect(rainGain);
    rainGain.connect(this.masterGain);
    rainSrc.start();

    // Warm distant ambient lounge chord (Fmaj9 soft drone)
    const freqs = [110.0, 164.81, 207.65, 246.94];
    const droneBus = this.ctx.createBiquadFilter();
    droneBus.type = 'lowpass';
    droneBus.frequency.value = 340;
    const droneGain = this.ctx.createGain();
    droneGain.gain.value = 0.09;
    droneBus.connect(droneGain);
    droneGain.connect(this.masterGain);

    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      osc.detune.value = (idx - 1.5) * 4.5;
      const g = this.ctx.createGain();
      g.gain.value = idx === 0 ? 0.4 : 0.22;
      osc.connect(g);
      g.connect(droneBus);
      osc.start();
    });

    this.nodesReady = true;
  }

  async toggle() {
    this._initGraph();
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    this.enabled = !this.enabled;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.enabled ? 0.42 : 0.0001, now, 0.35);
    return this.enabled;
  }
}
