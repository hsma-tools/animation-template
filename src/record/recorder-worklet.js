// Runs on the audio thread: forwards raw mic samples (channel 0) in 2048-sample blocks, with peak level.
class AnimRecorder extends AudioWorkletProcessor {
  constructor() {
    super();
    this.buf = new Float32Array(2048);
    this.n = 0;
    this.peak = 0;
  }

  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch) {
      for (let i = 0; i < ch.length; i++) {
        const v = ch[i];
        this.buf[this.n++] = v;
        const a = v < 0 ? -v : v;
        if (a > this.peak) this.peak = a;
        if (this.n === this.buf.length) {
          this.port.postMessage({ peak: this.peak, data: this.buf }, [this.buf.buffer]);
          this.buf = new Float32Array(2048);
          this.n = 0;
          this.peak = 0;
        }
      }
    }
    return true;
  }
}

registerProcessor('anim-recorder', AnimRecorder);
