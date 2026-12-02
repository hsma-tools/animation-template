// Web Audio playback of the clips at their layout times. The audio clock drives the picture,
// so sound and animation can't drift apart. Background music plays on its own gain node, which
// follows the ducking curve from src/engine/music.js.

import { gainAt, loopMusic, loopPosition } from './music.js';

export class AudioEngine {
  constructor() {
    this.ctx = new AudioContext({ latencyHint: 'interactive' });
    this.out = this.ctx.createGain();
    this.out.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain();
    this.musicGain.connect(this.out);
    this.cache = new Map();
    this.loops = new WeakMap();
    this.sources = [];
    this.t0 = 0;
    this.c0 = 0;
    this.rate = 1;
  }

  load(url) {
    if (!this.cache.has(url)) {
      const p = fetch(url)
        .then((r) => {
          if (!r.ok) throw new Error(`${r.status} ${url}`);
          return r.arrayBuffer();
        })
        .then((b) => this.ctx.decodeAudioData(b));
      p.catch(() => this.cache.delete(url));
      this.cache.set(url, p);
    }
    return this.cache.get(url);
  }

  /**
   * Start playback at timeline time t. clips: [{ start, end, buffer }].
   * music: { buffer, env, startOffset, loop } or null. Audio is muted at rates other than 1×.
   */
  async start(t, clips, rate = 1, music = null) {
    this.stop();
    if (this.ctx.state !== 'running') await this.ctx.resume();
    this.rate = rate;
    this.t0 = t;
    this.c0 = this.ctx.currentTime + 0.04;
    if (rate !== 1) return;
    for (const c of clips) {
      if (!c.buffer || c.start + c.buffer.duration <= t) continue;
      const src = this.ctx.createBufferSource();
      src.buffer = c.buffer;
      src.connect(this.out);
      const offset = Math.max(0, t - c.start);
      src.start(this.c0 + Math.max(0, c.start - t), offset);
      this.sources.push(src);
    }
    if (music?.buffer) this.startMusic(t, music);
  }

  /** The music buffer prepared for seamless looping, rebuilt only if the loop settings change. */
  looped(buffer, loop) {
    const key = JSON.stringify(loop);
    let hit = this.loops.get(buffer);
    if (hit?.key !== key) {
      const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i));
      const { channels: out, loopStart, loopEnd } = loopMusic(channels, buffer.sampleRate, loop);
      const prepared = this.ctx.createBuffer(out.length, out[0].length, buffer.sampleRate);
      out.forEach((data, i) => prepared.copyToChannel(data, i));
      hit = { key, buffer: prepared, loopStart, loopEnd };
      this.loops.set(buffer, hit);
    }
    return hit;
  }

  startMusic(t, { buffer, env, startOffset = 0, loop = null }) {
    const g = this.musicGain.gain;
    g.cancelScheduledValues(0);
    g.setValueAtTime(gainAt(env, t), this.c0);
    for (const [bt, bg] of env) if (bt > t) g.linearRampToValueAtTime(bg, this.c0 + (bt - t));
    const src = this.ctx.createBufferSource();
    const music = this.looped(buffer, loop);
    src.buffer = music.buffer;
    src.loop = true;
    src.loopStart = music.loopStart;
    src.loopEnd = music.loopEnd;
    src.connect(this.musicGain);
    src.start(this.c0, loopPosition(t + startOffset, music.loopStart, music.loopEnd));
    this.sources.push(src);
  }

  stop() {
    for (const s of this.sources) {
      try {
        s.stop();
        s.disconnect();
      } catch {
        /* already stopped */
      }
    }
    this.sources = [];
    this.musicGain.gain.cancelScheduledValues(0);
  }

  /** Current timeline time while playing. */
  now() {
    return this.t0 + Math.max(0, this.ctx.currentTime - this.c0) * this.rate;
  }
}
