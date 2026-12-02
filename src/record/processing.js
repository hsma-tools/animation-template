// Take processing: silence trimming, level matching, WAV encoding.

const WIN = 0.01; // 10 ms analysis windows

function windowsRms(x, sr) {
  const n = Math.max(1, Math.round(sr * WIN));
  const out = new Float32Array(Math.ceil(x.length / n));
  for (let w = 0; w < out.length; w++) {
    let s = 0;
    const a = w * n;
    const b = Math.min(x.length, a + n);
    for (let i = a; i < b; i++) s += x[i] * x[i];
    out[w] = Math.sqrt(s / Math.max(1, b - a));
  }
  return { rms: out, n };
}

/**
 * Find speech: first/last run of >= 4 windows (40 ms) above a threshold set from the noise floor
 * and the loudest part. Ignores the last 150 ms (the key press that stopped recording).
 */
export function speechBounds(x, sr) {
  const { rms, n } = windowsRms(x, sr);
  const usable = Math.max(1, rms.length - Math.round(0.15 / WIN));
  const sorted = Array.from(rms.subarray(0, usable)).sort((a, b) => a - b);
  const noise = sorted[Math.floor(sorted.length * 0.1)] || 1e-5;
  const peak = sorted[sorted.length - 1] || 0;
  const thr = Math.max(noise * 4, peak * 0.06, 0.003);
  const RUN = 4;
  let first = -1;
  let last = -1;
  let run = 0;
  for (let w = 0; w < usable; w++) {
    run = rms[w] > thr ? run + 1 : 0;
    if (run >= RUN) {
      if (first < 0) first = w - RUN + 1;
      last = w;
    }
  }
  let speechSq = 0;
  let speechN = 0;
  for (let w = Math.max(0, first); w <= last; w++) {
    if (rms[w] > thr) {
      speechSq += rms[w] * rms[w];
      speechN++;
    }
  }
  return {
    found: first >= 0,
    start: first < 0 ? 0 : first * n,
    end: last < 0 ? x.length : Math.min(x.length, (last + 1) * n),
    speechRms: speechN ? Math.sqrt(speechSq / speechN) : 0,
    noise,
  };
}

/** Trim + level-match + 10 ms fades. Returns a new Float32Array and a report. */
export function processTake(x, sr, { trim = true, levelMatch = true, padStart = 0.15, padEnd = 0.35, targetDb = -20, ceilingDb = -1 } = {}) {
  const b = speechBounds(x, sr);
  let a = 0;
  let z = x.length;
  if (trim && b.found) {
    a = Math.max(0, b.start - Math.round(padStart * sr));
    z = Math.min(x.length - Math.round(0.15 * sr), b.end + Math.round(padEnd * sr));
    z = Math.max(z, a + 1);
  }
  const y = x.slice(a, z);

  let gain = 1;
  if (levelMatch && b.speechRms > 0) {
    let peak = 0;
    for (let i = 0; i < y.length; i++) peak = Math.max(peak, Math.abs(y[i]));
    const target = 10 ** (targetDb / 20);
    const ceiling = 10 ** (ceilingDb / 20);
    gain = Math.min(target / b.speechRms, peak > 0 ? ceiling / peak : 1);
    for (let i = 0; i < y.length; i++) y[i] *= gain;
  }

  const f = Math.min(Math.round(0.01 * sr), Math.floor(y.length / 2));
  for (let i = 0; i < f; i++) {
    y[i] *= i / f;
    y[y.length - 1 - i] *= i / f;
  }
  return { samples: y, report: { trimmedStart: a / sr, trimmedEnd: (x.length - z) / sr, gainDb: 20 * Math.log10(gain), found: b.found } };
}

/** 16-bit PCM mono WAV. */
export function encodeWav(samples, sr) {
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buf);
  const str = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF');
  v.setUint32(4, 36 + samples.length * 2, true);
  str(8, 'WAVE');
  str(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, sr, true);
  v.setUint32(28, sr * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  str(36, 'data');
  v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buf], { type: 'audio/wav' });
}
