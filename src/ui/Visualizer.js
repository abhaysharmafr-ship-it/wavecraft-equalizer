export class Visualizer {
  constructor(canvas, engine) {
    this.canvas = canvas;
    this.context = canvas.getContext('2d');
    this.engine = engine;
    this.animationFrame = 0;
    this.resizeObserver = null;
    this.width = 0;
    this.height = 0;
    this.bars = 72;
    this.draw = this.draw.bind(this);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(canvas);
    }
    this.resize();
    this.start();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(1, Math.floor(rect.width * ratio));
    this.height = Math.max(1, Math.floor(rect.height * ratio));
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.context.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.cssWidth = rect.width;
    this.cssHeight = rect.height;
  }

  start() {
    if (!this.animationFrame) this.animationFrame = requestAnimationFrame(this.draw);
  }

  draw() {
    this.animationFrame = requestAnimationFrame(this.draw);
    const { context, cssWidth: width, cssHeight: height } = this;
    if (!width || !height) return;

    context.clearRect(0, 0, width, height);
    context.strokeStyle = 'rgba(255,255,255,0.075)';
    context.lineWidth = 1;
    for (let line = 1; line < 4; line += 1) {
      const y = (height / 4) * line;
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(width, y);
      context.stroke();
    }

    const data = this.engine.getFrequencyData();
    if (!data) {
      this.#drawIdle(width, height);
      return;
    }

    const gap = 3;
    const barWidth = Math.max(2, (width - (this.bars - 1) * gap) / this.bars);
    const sampleRate = this.engine.getSampleRate();
    const fftSize = this.engine.getFftSize();
    const minFrequency = 20;
    const maxFrequency = Math.min(20000, sampleRate / 2);
    for (let index = 0; index < this.bars; index += 1) {
      const progress = index / Math.max(1, this.bars - 1);
      const frequency = minFrequency * ((maxFrequency / minFrequency) ** progress);
      const bin = Math.min(data.length - 1, Math.max(0, Math.round((frequency / sampleRate) * fftSize)));
      const value = data[bin] / 255;
      const shaped = Math.pow(value, 1.35);
      const barHeight = Math.max(2, shaped * height * 0.88);
      const x = index * (barWidth + gap);
      const y = height - barHeight;
      const gradient = context.createLinearGradient(0, y, 0, height);
      gradient.addColorStop(0, '#d9f99d');
      gradient.addColorStop(1, '#83a84d');
      context.fillStyle = gradient;
      context.fillRect(x, y, barWidth, barHeight);
    }
  }

  #drawIdle(width, height) {
    const middle = height * 0.58;
    this.context.strokeStyle = 'rgba(197,243,107,0.42)';
    this.context.lineWidth = 1.5;
    this.context.beginPath();
    for (let x = 0; x <= width; x += 4) {
      const y = middle + Math.sin(x * 0.035) * 3 + Math.sin(x * 0.012) * 5;
      if (x === 0) this.context.moveTo(x, y);
      else this.context.lineTo(x, y);
    }
    this.context.stroke();
  }

  destroy() {
    cancelAnimationFrame(this.animationFrame);
    this.resizeObserver?.disconnect();
  }
}
