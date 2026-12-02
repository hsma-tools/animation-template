"""Word-level alignment of recorded takes against the script, using faster-whisper locally.

Usage (normally run via `npm run align`, which writes the job file):
    .venv/Scripts/python tools/align.py job.json result.json

job.json:    {"model": "base.en", "clips": [{"id", "audio", "text", "words": [script words...]}]}
result.json: {clipId: {"words": [{"start", "end"} | null per script word], "heard": [...], "mismatches": [...]}}

Nothing leaves the machine. The model is downloaded once (to the Hugging Face cache) on first use.
"""

import difflib
import json
import re
import sys


def norm(w: str) -> str:
    # Must match normWord() in src/script/text.js
    w = w.lower().replace("’", "").replace("'", "")
    return re.sub(r"[^a-z0-9]", "", w)


def glossary(words):
    """Acronyms, numbers and names from the script, to bias spelling.
    (Don't prompt with the whole script: Whisper then treats it as already said and skips it.)"""
    keep = []
    for i, w in enumerate(words):
        t = re.sub(r"[^\w-]", "", w)
        if not t:
            continue
        if any(ch.isdigit() for ch in t) or (len(t) > 1 and t.isupper()) or (i > 0 and t[0].isupper() and not words[i - 1].endswith((".", "?", "!", ":"))):
            if t not in keep:
                keep.append(t)
    return ", ".join(keep) + "." if keep else None


def align_clip(model, clip):
    segments, info = model.transcribe(
        clip["audio"],
        language="en",
        word_timestamps=True,
        initial_prompt=glossary(clip["words"]),
        condition_on_previous_text=False,
        beam_size=5,
        vad_filter=True,  # ignores leading/trailing silence; reduces hallucinated words
        vad_parameters={"min_silence_duration_ms": 400, "speech_pad_ms": 200},
    )
    heard = []
    for seg in segments:
        for w in seg.words or []:
            token = w.word.strip()
            if norm(token):
                heard.append({"w": token, "start": round(w.start, 3), "end": round(w.end, 3)})

    a = [norm(w) for w in clip["words"]]
    b = [norm(h["w"]) for h in heard]
    times = [None] * len(a)
    mismatches = []
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1):
                h = heard[j1 + k]
                times[i1 + k] = {"start": h["start"], "end": h["end"]}
        elif tag == "replace":
            # Spread the script words across the span of what was heard.
            s, e = heard[j1]["start"], heard[j2 - 1]["end"]
            n = i2 - i1
            for k in range(n):
                times[i1 + k] = {"start": round(s + (e - s) * k / n, 3), "end": round(s + (e - s) * (k + 1) / n, 3)}
            if "".join(a[i1:i2]) != "".join(b[j1:j2]):
                mismatches.append({
                    "type": "different",
                    "script": " ".join(clip["words"][i1:i2]),
                    "heard": " ".join(h["w"] for h in heard[j1:j2]),
                    "at": s,
                })
        elif tag == "delete":
            at = heard[j1]["start"] if j1 < len(heard) else (heard[-1]["end"] if heard else 0)
            mismatches.append({"type": "missing", "script": " ".join(clip["words"][i1:i2]), "heard": "", "at": at})
        elif tag == "insert":
            mismatches.append({"type": "extra", "script": "", "heard": " ".join(h["w"] for h in heard[j1:j2]), "at": heard[j1]["start"]})

    return {"words": times, "heard": heard, "mismatches": mismatches, "audioDuration": round(info.duration, 3)}


def main():
    job_path, out_path = sys.argv[1], sys.argv[2]
    with open(job_path, encoding="utf-8") as f:
        job = json.load(f)

    from faster_whisper import WhisperModel

    model_name = job.get("model", "base.en")
    print(f"Loading Whisper model '{model_name}' (first run downloads it)...", file=sys.stderr, flush=True)
    model = WhisperModel(model_name, device="cpu", compute_type="int8")

    results = {}
    for clip in job["clips"]:
        print(f"Aligning {clip['id']}...", file=sys.stderr, flush=True)
        try:
            results[clip["id"]] = align_clip(model, clip)
        except Exception as e:  # keep going with the other clips
            print(f"  failed: {e}", file=sys.stderr, flush=True)
            results[clip["id"]] = {"error": str(e)}

    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(results, f)


if __name__ == "__main__":
    main()
