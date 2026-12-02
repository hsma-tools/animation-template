// Builds caption chunks from the layout. Used for the preview overlay and the .srt export.

const MAX_WORDS = 13;

export function buildCaptions(layout) {
  const out = [];
  for (const clip of layout.clips) {
    const chunks = [];
    let cur = [];
    clip.words.forEach((w, i) => {
      cur.push(i);
      const endSentence = /[.?!]["”’]?$/.test(w);
      const softBreak = /[,;:]["”’]?$/.test(w) && cur.length >= 6;
      if (endSentence || softBreak || cur.length >= MAX_WORDS) {
        chunks.push(cur);
        cur = [];
      }
    });
    if (cur.length) chunks.push(cur);

    chunks.forEach((idx, k) => {
      const start = clip.wordTime(idx[0]);
      const next = chunks[k + 1];
      const end = next ? clip.wordTime(next[0]) : clip.end;
      out.push({ start, end, clipId: clip.id, text: idx.map((i) => clip.words[i]).join(' ') });
    });
  }
  return out;
}

function srtTime(s) {
  const ms = Math.max(0, Math.round(s * 1000));
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const sec = Math.floor((ms % 60000) / 1000);
  const r = ms % 1000;
  const p = (n, w = 2) => String(n).padStart(w, '0');
  return `${p(h)}:${p(m)}:${p(sec)},${p(r, 3)}`;
}

/** captions within [from, to), shifted so `from` is 0. */
export function toSrt(captions, from = 0, to = Infinity) {
  return captions
    .filter((c) => c.end > from && c.start < to)
    .map((c, i) => `${i + 1}\n${srtTime(Math.max(0, c.start - from))} --> ${srtTime(Math.min(to, c.end) - from)}\n${c.text}\n`)
    .join('\n');
}

/** SRT text -> WebVTT text (browsers' <track> only accepts VTT). Only the timing lines change. */
export function srtToVtt(srt) {
  const body = srt
    .replace(/\r\n?/g, '\n')
    .trim()
    .split(/\n{2,}/)
    .map((block) => {
      const lines = block.split('\n');
      if (/^\d+$/.test(lines[0]) && lines[1]?.includes('-->')) lines.shift(); // cue index: optional in VTT
      lines[0] = lines[0].replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2');
      return lines.join('\n');
    })
    .join('\n\n');
  return `WEBVTT\n\n${body}\n`;
}
