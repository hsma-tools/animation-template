// Small wording fixes made from the record page (POST /api/clip-text, POST /api/take-matches).
//
// editClipText rewrites one clip's text in src/script/narration.js (in place, so comments and layout survive)
// and the matching "**clipId**: …" line in TRANSCRIPT.md. Cue markers may move but not be added, removed or
// renamed: scenes refer to them by name, so those changes stay with the change-wording workflow.
//
// markTakeMatches says an existing take already speaks the current wording (e.g. you ad-libbed a better line,
// kept it, then fixed the script to match). It re-stamps that one take's textHash and notes the old hash.

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, loadScript, readManifest, writeManifest } from './manifest.mjs';

const NARRATION = path.join(ROOT, 'src/script/narration.js');
const TRANSCRIPT = path.join(ROOT, 'TRANSCRIPT.md');

const textLib = () => import(pathToFileURL(path.join(ROOT, 'src/script/text.js')).href);

export class EditError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function writeAtomic(file, data) {
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, data);
  fs.renameSync(tmp, file);
}

const reEscape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * @param {{ clipId: string, text: string, base: string }} req  base = the clip text the page was showing
 * @returns {Promise<{ unchanged?: true, wordsChanged: boolean, transcript: 'updated' | 'not-found' | 'unchanged' }>}
 */
export async function editClipText({ clipId, text, base }) {
  const { parseClip, hashText } = await textLib();
  const { clips } = await loadScript();
  const clip = clips.find((c) => c.id === clipId);
  if (!clip) throw new EditError(404, `Unknown clip ${clipId}`);
  if (typeof text !== 'string' || typeof base !== 'string') throw new EditError(400, 'Expected { text, base }');
  if (clip.text !== base) throw new EditError(409, 'narration.js has changed since this page loaded. Reload the page and try again.');

  // One line, single spaces: the transcript keeps each clip on one line.
  text = text.replace(/\s+/g, ' ').trim();
  if (!text) throw new EditError(400, 'The clip text is empty.');
  if (/[`\\]|\$\{/.test(text)) throw new EditError(400, 'The text can’t contain a backtick, a backslash or “${”.');

  let parsed;
  try {
    parsed = parseClip(text);
  } catch (e) {
    throw new EditError(400, e.message);
  }
  if (!parsed.words.length) throw new EditError(400, 'The clip has no spoken words.');
  const before = Object.keys(clip.parsed.cues);
  const after = Object.keys(parsed.cues);
  const missing = before.filter((c) => !after.includes(c));
  const extra = after.filter((c) => !before.includes(c));
  if (missing.length || extra.length) {
    throw new EditError(
      400,
      [missing.length && `missing ${missing.map((c) => `[[${c}]]`).join(', ')}`, extra.length && `new ${extra.map((c) => `[[${c}]]`).join(', ')}`]
        .filter(Boolean)
        .join('; ') + '. Cue markers can be moved but not added, removed or renamed here (scenes use them): ask Claude for that.',
    );
  }
  if (text === clip.text) return { unchanged: true, wordsChanged: false, transcript: 'unchanged' };

  // narration.js: replace the template literal that follows this clip's id, and nothing else.
  const original = fs.readFileSync(NARRATION, 'utf8');
  const re = new RegExp(`(id:\\s*(['"])${reEscape(clipId)}\\2\\s*,\\s*text:\\s*\`)([^\`]*)(\`)`, 'g');
  const hits = [...original.matchAll(re)];
  if (hits.length !== 1) throw new EditError(500, `Found ${hits.length} places for ${clipId} in narration.js (expected one). Edit it by hand or ask Claude.`);
  const updated = original.replace(re, (_, open, _q, _old, close) => open + text + close);
  writeAtomic(NARRATION, updated);

  // Read it back as the tools will, and put the file back if anything is off.
  try {
    const check = (await loadScript()).clips.find((c) => c.id === clipId);
    if (check?.text !== text) throw new Error('the clip did not read back as written');
  } catch (e) {
    writeAtomic(NARRATION, original);
    throw new EditError(500, `narration.js was left unchanged: ${e.message}`);
  }

  // TRANSCRIPT.md: the "**clipId**: …" line, if there is exactly one.
  let transcript = 'not-found';
  if (fs.existsSync(TRANSCRIPT)) {
    const md = fs.readFileSync(TRANSCRIPT, 'utf8');
    const line = new RegExp(`^\\*\\*${reEscape(clipId)}\\*\\*: .*$`, 'gm');
    if ((md.match(line) || []).length === 1) {
      writeAtomic(TRANSCRIPT, md.replace(line, () => `**${clipId}**: ${parsed.spoken}`));
      transcript = 'updated';
    }
  }

  return { wordsChanged: hashText(text) !== clip.hash, transcript };
}

/** Mark one take of a clip as speaking the clip's current wording. */
export async function markTakeMatches({ clipId, file }) {
  const { clips } = await loadScript();
  const clip = clips.find((c) => c.id === clipId);
  if (!clip) throw new EditError(404, `Unknown clip ${clipId}`);
  const m = readManifest();
  const take = m.clips[clipId]?.takes?.[file];
  if (!take) throw new EditError(404, 'No such take');
  if (take.textHash === clip.hash) return { unchanged: true };
  take.restampedFrom = take.textHash;
  take.restampedAt = new Date().toISOString();
  take.textHash = clip.hash;
  writeManifest(m);
  return { ok: true };
}
