// Shared by the browser and the Node tools. Keep this free of DOM / Node APIs.
//
// Clip text conventions (see narration.js):
//   [[cueName]]  marks a visual cue on the word that follows it.
//                A marker with no word after it sits at the end of the clip.
//   *word*       emphasis: shown in italics on the teleprompter, ignored everywhere else.

const TOKEN = /\[\[([A-Za-z0-9_-]+)\]\]|[^\s[]+/g;

/** Normalise one word for matching/hashing: lowercase, letters and digits only. */
export function normWord(w) {
  return w.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]/g, '');
}

/**
 * Parse clip text into display words and cue positions.
 * @returns {{ words: string[], cues: Record<string, number>, spoken: string, charStart: number[], totalChars: number }}
 *   cues maps cue name -> word index (words.length means "end of clip").
 *   charStart[i] is the character offset of word i in `spoken` (used for proportional timing).
 */
export function parseClip(text) {
  const words = [];
  const cues = {};
  let m;
  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(text))) {
    if (m[1]) {
      if (m[1] in cues) throw new Error(`Cue "${m[1]}" used twice in: ${text.slice(0, 60)}…`);
      cues[m[1]] = words.length;
    } else {
      words.push(m[0]);
    }
  }
  const display = words.map(stripEmphasis);
  const charStart = [];
  let pos = 0;
  for (const w of display) {
    charStart.push(pos);
    pos += w.length + 1;
  }
  return { words: display, cues, spoken: display.join(' '), charStart, totalChars: Math.max(1, pos - 1) };
}

export function stripEmphasis(s) {
  return s.replace(/\*/g, '');
}

/** The text as it should be read aloud, markers removed, emphasis kept (for the teleprompter). */
export function teleprompterText(text) {
  return text.replace(/\[\[[A-Za-z0-9_-]+\]\]/g, '').replace(/\s+/g, ' ').trim();
}

/** Hash of the spoken words only, so moving a cue or a comma never marks a recording as stale. */
export function hashText(text) {
  const { words } = parseClip(text);
  const s = words.map(normWord).filter(Boolean).join(' ');
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

export function wordCount(text) {
  return parseClip(text).words.length;
}

/** Flatten scenes -> clips with scene info attached, and check cue names are unique. */
export function allClips(scenes) {
  const out = [];
  const seen = new Map();
  for (const scene of scenes) {
    for (const clip of scene.clips) {
      const parsed = parseClip(clip.text);
      for (const name of Object.keys(parsed.cues)) {
        if (seen.has(name)) throw new Error(`Cue "${name}" is used in both ${seen.get(name)} and ${clip.id}. Cue names must be unique.`);
        seen.set(name, clip.id);
      }
      out.push({ ...clip, sceneId: scene.id, parsed, hash: hashText(clip.text) });
    }
  }
  return out;
}
