import { EQ_BANDS, dbToLinear, normalizeGain, normalizeOutput, normalizePreamp } from '../core/equalizer.js';

const SMOOTHING_TIME = 0.025;

export class AudioEngine {
  constructor(audioElement) {
    if (!audioElement) throw new TypeError('An audio element is required.');
    this.audioElement = audioElement;
    this.context = null;
    this.source = null;
    this.preampNode = null;
    this.filters = new Map();
    this.dryGain = null;
    this.wetGain = null;
    this.outputGain = null;
    this.analyser = null;
    this.frequencyData = null;
    this.initialized = false;
  }

  async initialize() {
    if (!this.initialized) this.#buildGraph();
    if (this.context.state === 'suspended') await this.context.resume();
    return this;
  }

  #buildGraph() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      throw new Error('Web Audio API is not supported in this browser. Try a current version of Chrome, Edge, Firefox, or Safari.');
    }

    this.context = new AudioContextClass();
    this.source = this.context.createMediaElementSource(this.audioElement);
    this.preampNode = this.context.createGain();
    this.dryGain = this.context.createGain();
    this.wetGain = this.context.createGain();
    this.outputGain = this.context.createGain();
    this.analyser = this.context.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.78;
    this.frequencyData = new Uint8Array(this.analyser.frequencyBinCount);

    let previousNode = this.preampNode;
    for (const band of EQ_BANDS) {
      const filter = this.context.createBiquadFilter();
      filter.type = band.type;
      filter.frequency.value = band.frequency;
      filter.Q.value = band.q;
      filter.gain.value = 0;
      previousNode.connect(filter);
      previousNode = filter;
      this.filters.set(band.id, filter);
    }

    this.source.connect(this.preampNode);
    this.preampNode.connect(this.dryGain);
    this.preampNode.connect(this.filters.get(EQ_BANDS[0].id));
    previousNode.connect(this.wetGain);
    this.dryGain.connect(this.analyser);
    this.wetGain.connect(this.analyser);
    this.analyser.connect(this.outputGain);
    this.outputGain.connect(this.context.destination);
    this.outputGain.gain.value = 0.82;
    this.dryGain.gain.value = 0;
    this.wetGain.gain.value = 1;
    this.initialized = true;
  }

  setGains(gains) {
    for (const [id, filter] of this.filters) {
      const gain = normalizeGain(gains?.[id]);
      filter.gain.setTargetAtTime(gain, this.context.currentTime, SMOOTHING_TIME);
    }
  }

  setPreamp(db) {
    if (!this.preampNode) return;
    this.preampNode.gain.setTargetAtTime(dbToLinear(normalizePreamp(db)), this.context.currentTime, SMOOTHING_TIME);
  }

  setOutput(value) {
    if (!this.outputGain) return;
    this.outputGain.gain.setTargetAtTime(normalizeOutput(value), this.context.currentTime, SMOOTHING_TIME);
  }

  setBypass(bypassed) {
    if (!this.dryGain || !this.wetGain) return;
    const now = this.context.currentTime;
    const dry = bypassed ? 1 : 0;
    const wet = bypassed ? 0 : 1;
    this.dryGain.gain.setTargetAtTime(dry, now, SMOOTHING_TIME);
    this.wetGain.gain.setTargetAtTime(wet, now, SMOOTHING_TIME);
  }

  getFrequencyData() {
    if (!this.analyser || !this.frequencyData) return null;
    this.analyser.getByteFrequencyData(this.frequencyData);
    return this.frequencyData;
  }

  getFrequencyBinCount() {
    return this.analyser?.frequencyBinCount ?? 0;
  }

  getSampleRate() {
    return this.context?.sampleRate ?? 48000;
  }

  getFftSize() {
    return this.analyser?.fftSize ?? 2048;
  }

  async destroy() {
    if (this.context && this.context.state !== 'closed') await this.context.close();
    this.initialized = false;
  }
}
