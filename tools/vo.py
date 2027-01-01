"""vo.py — build the timed voice-over (vo.wav + timeline.json) from the ElevenLabs take.

Usage:
    python tools/vo.py <slug> [--wpm 240] [--pauses "7:0.3,10:0.25,13:0.3,14:0.2"] [--test] [--words] [--head ""]

Inputs : episodes/<slug>/lines.json, audio/vo/take_v1.mp3 (raw transcription cached in audio/vo/take_v1_raw.json)
Outputs: episodes/<slug>/audio/vo.wav, episodes/<slug>/timeline.json   (--test: audio/vo_test.wav only)

Steps: word timestamps (faster-whisper) -> align to lines.json -> cut only long silences and insert the
designated pauses -> time-stretch with ffmpeg atempo to the target rate -> recompute word times -> checks.
"""
import array
import difflib
import json
import math
import os
import re
import subprocess
import sys
import wave

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FFMPEG = r"C:\Users\User\.stacher\ffmpeg.exe"
SR = 48000

# ---------- number words -> digits ----------
ONES = {"zero": 0, "one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6, "seven": 7, "eight": 8, "nine": 9,
        "ten": 10, "eleven": 11, "twelve": 12, "thirteen": 13, "fourteen": 14, "fifteen": 15, "sixteen": 16,
        "seventeen": 17, "eighteen": 18, "nineteen": 19}
TENS = {"twenty": 20, "thirty": 30, "forty": 40, "fifty": 50, "sixty": 60, "seventy": 70, "eighty": 80, "ninety": 90}
COMPOSITE = {"seventyseven": "77", "eighteenseventies": "1870s", "nineteenseventies": "1970s", "eighteensixties": "1860s",
             "eighteenfifties": "1850s", "eighteenforties": "1840s", "eighteenthirties": "1830s", "eighteentwenties": "1820s",
             "nineties": "90s", "seventies": "70s", "sixties": "60s"}


def norm(tok):
    return re.sub(r"[^a-z0-9]", "", tok.lower())


def is_numword(tok):
    t = norm(tok)
    return t in ONES or t in TENS or t in ("hundred", "thousand") or t in COMPOSITE


def is_numtok(tok):
    t = norm(tok)
    return bool(re.fullmatch(r"\d[\d,]*s?", t))


def is_num(tok):
    return is_numword(tok) or is_numtok(tok)


def parse_num(words):
    raw = [norm(w).replace(",", "") for w in words]
    if len(raw) == 1:
        t = raw[0]
        if t in COMPOSITE:
            return COMPOSITE[t]
        if re.fullmatch(r"\d+s", t):
            return t
        if re.fullmatch(r"\d+", t):
            return t
    if len(raw) > 1 and all(t.isdigit() for t in raw) and any(w.strip().startswith(",") for w in words[1:]):
        return "".join(raw)
    comp = "".join(raw)
    if comp in COMPOSITE:
        return COMPOSITE[comp]
    total, cur, ok = 0, 0, True
    for t in raw:
        if t in ("and", "a", "an"):
            continue
        if t in ONES:
            cur += ONES[t]
        elif t in TENS:
            cur += TENS[t]
        elif t in COMPOSITE and COMPOSITE[t].isdigit():
            cur += int(COMPOSITE[t])
        elif t == "hundred":
            cur = max(cur, 1) * 100
        elif t == "thousand":
            total += max(cur, 1) * 1000
            cur = 0
        elif re.fullmatch(r"\d+", t):
            cur += int(t)
        else:
            ok = False
            break
    return str(total + cur) if ok and (total + cur) > 0 else None


def canon(tokens):
    """List of (canonical string, span_len)."""
    out, i, n = [], 0, len(tokens)
    while i < n:
        if is_num(tokens[i]):
            j = i
            while j < n and is_num(tokens[j]):
                j += 1
            c = parse_num(tokens[i:j])
            out.append((c if c is not None else norm("".join(tokens[i:j])), j - i))
            i = j
        else:
            out.append((norm(tokens[i]), 1))
            i += 1
    return out


def merge_splits(ref_tokens, hyp_words):
    """Merge adjacent words on either side when their concatenation equals a word on the other side
    (e.g. hyp 'mountain'+'side' vs ref 'mountainside'). Returns new hyp_words list of dicts with 'w','t0','t1'."""
    refset = {norm(t) for t in ref_tokens}
    hw = [dict(w) for w in hyp_words]
    out = []
    i = 0
    while i < len(hw):
        if i + 1 < len(hw):
            a, b = hw[i], hw[i + 1]
            if norm(a["w"]) + norm(b["w"]) in refset:
                out.append({"w": a["w"] + b["w"], "t0": a["t0"], "t1": b["t1"], "p": min(a.get("p", 1), b.get("p", 1))})
                i += 2
                continue
        out.append(hw[i])
        i += 1
    return out


def align(ref_tokens, hyp_words):
    hyp_words = merge_splits(ref_tokens, hyp_words)
    rc = canon(ref_tokens)
    hw = [w["w"] for w in hyp_words]
    hc = canon(hw)
    r_spans, k = [], 0
    for c, ln in rc:
        r_spans.append((c, list(range(k, k + ln))))
        k += ln
    h_spans, k = [], 0
    for c, ln in hc:
        h_spans.append((c, list(range(k, k + ln))))
        k += ln
    a = [x[0] for x in r_spans]
    b = [x[0] for x in h_spans]
    times = [None] * len(ref_tokens)
    sm = difflib.SequenceMatcher(a=a, b=b, autojunk=False)
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            for ri, hi in zip(range(i1, i2), range(j1, j2)):
                r_idx, h_idx = r_spans[ri][1], h_spans[hi][1]
                t0, t1 = hyp_words[h_idx[0]]["t0"], hyp_words[h_idx[-1]]["t1"]
                if len(r_idx) == 1:
                    times[r_idx[0]] = (t0, t1)
                else:
                    lens = [len(ref_tokens[i]) + 1 for i in r_idx]
                    tot, cur = sum(lens), t0
                    for i, L in zip(r_idx, lens):
                        d = (t1 - t0) * L / tot
                        times[i] = (cur, cur + d)
                        cur += d
    # interpolation of unmatched ref tokens
    n = len(ref_tokens)
    i = 0
    while i < n:
        if times[i] is None:
            j = i
            while j < n and times[j] is None:
                j += 1
            prev = times[i - 1][1] if i > 0 and times[i - 1] else None
            nxt = times[j][0] if j < n and times[j] else None
            if prev is None and nxt is None:
                prev, nxt = 0.0, 0.3 * (j - i)
            elif prev is None:
                prev = nxt - 0.3 * (j - i)
            elif nxt is None:
                nxt = prev + 0.3 * (j - i)
            for k in range(i, j):
                times[k] = (prev + (nxt - prev) * (k - i) / (j - i), prev + (nxt - prev) * (k - i + 1) / (j - i))
            i = j
        else:
            i += 1
    for i in range(1, n):
        if times[i][0] < times[i - 1][1]:
            times[i] = (max(times[i][0], times[i - 1][1]), max(times[i][1], times[i - 1][1] + 0.05))
    return times, a, b


def transcribe(path, cache=None):
    if cache and os.path.exists(cache):
        with open(cache, "r", encoding="utf-8") as f:
            return json.load(f)
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from vo_transcribe import transcribe as _tr
    res = _tr(path)
    if cache:
        with open(cache, "w", encoding="utf-8") as f:
            json.dump(res, f, ensure_ascii=False, indent=1)
    return res


def read_f32(path):
    a = array.array("f")
    with open(path, "rb") as f:
        a.frombytes(f.read())
    return a


def write_wav(path, samples, sr=SR):
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        frames = array.array("h", [max(-32767, min(32767, int(s * 32767))) for s in samples])
        w.writeframes(frames.tobytes())


def main():
    args = sys.argv[1:]
    slug = args[0]
    wpm, pauses, test, words_only = 240.0, {}, False, False
    i = 1
    while i < len(args):
        if args[i] == "--wpm":
            wpm = float(args[i + 1]); i += 2
        elif args[i] == "--pauses":
            for part in args[i + 1].split(","):
                if part.strip():
                    k, v = part.split(":")
                    pauses[int(k)] = float(v)
            i += 2
        elif args[i] == "--test":
            test = True; i += 1
        elif args[i] == "--words":
            words_only = True; i += 1
        elif args[i] == "--head":
            i += 2
        else:
            i += 1
    ep = os.path.join(ROOT, "episodes", slug)
    with open(os.path.join(ep, "lines.json"), "r", encoding="utf-8") as f:
        lines = json.load(f)
    ref_tokens, token_line = [], []
    for li, ln in enumerate(lines, 1):
        for pos, w in enumerate(ln["text"].split()):
            ref_tokens.append(w)
            token_line.append((li, pos))
    if words_only:
        for i, (w, (li, pos)) in enumerate(zip(ref_tokens, token_line)):
            print(i, f"l{li}.{pos}", w)
        return
    mp3 = os.path.join(ep, "audio", "vo", "take_v1.mp3")
    raw_cache = os.path.join(ep, "audio", "vo", "take_v1_raw.json")
    tr = transcribe(mp3, raw_cache)
    times, a, b = align(ref_tokens, tr["words"])
    sm = difflib.SequenceMatcher(a=a, b=b, autojunk=False)
    print(f"raw take: {tr['duration']} s, transcript similarity (canonical) {sm.ratio():.4f}")
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag != "equal":
            print("  RAW DIFF", tag, "ref:", " ".join(a[i1:i2]) or "-", "| heard:", " ".join(b[j1:j2]) or "-")

    # ---- silence cut plan (raw timeline) ----
    tmp = os.path.join(ep, "audio", "_tmp")
    os.makedirs(tmp, exist_ok=True)
    raw_f32 = os.path.join(tmp, "take.f32")
    subprocess.run([FFMPEG, "-y", "-v", "error", "-i", mp3, "-ar", str(SR), "-ac", "1", "-f", "f32le", raw_f32], check=True)
    src = read_f32(raw_f32)
    n = len(ref_tokens)
    # ---- frame energy (5 ms frames) and acoustic refinement of word times ----
    # Whisper word edges run early / late (final consonants arrive after its t1, next onsets before its t0),
    # so every word start = first loud frame near whisper t0, every word end = last loud frame near whisper t1.
    hop_t = 0.005
    hop = int(hop_t * SR)
    nfr = len(src) // hop
    er = [0.0] * nfr
    for k in range(nfr):
        p = k * hop
        seg = src[p:p + hop]
        s = 0.0
        for x in seg:
            s += x * x
        er[k] = (s / hop) ** 0.5
    overall = (sum(x * x for x in src[::17]) / max(1, len(src[::17]))) ** 0.5
    thr = 0.10 * overall

    def loud(k):
        return 0 <= k < nfr and er[k] >= thr

    starts, ends = [], []
    for i in range(n):
        t0, t1 = times[i]
        lo = max(0, int((t0 - 0.08) / hop_t))
        hi = min(nfr - 1, int((t0 + 0.30) / hop_t))
        if i > 0:
            lo = max(lo, int(ends[-1] / hop_t) + 1)
        k = lo
        while k <= hi and not loud(k):
            k += 1
        st = k * hop_t if k <= hi else t0
        starts.append(st)
        lo2 = max(int(st / hop_t), int((t1 - 0.10) / hop_t))
        hi2 = min(nfr - 1, int((t1 + 0.35) / hop_t))
        k = hi2
        while k >= lo2 and not loud(k):
            k -= 1
        en = min((k + 1) * hop_t, len(src) / SR) if k >= lo2 else t1
        if en <= st:
            en = st + 0.02
        ends.append(en)
    # a word may not run past the next word's onset
    for i in range(n - 1):
        if starts[i + 1] - starts[i] < 0.04:
            # very short word (e.g. "a"): give it a sliver ending at the next onset
            starts[i + 1] = max(starts[i + 1], starts[i] + 0.02)
        if ends[i] > starts[i + 1] - 0.001:
            ends[i] = starts[i + 1] - 0.001
        if ends[i] < starts[i] + 0.005:
            ends[i] = starts[i] + 0.005
    times = [(starts[i], ends[i]) for i in range(n)]
    A = max(0.0, times[0][1] - 0.3)  # never used beyond the first word
    A = 0.0
    B = min(len(src) / SR, times[-1][1] + 0.20)

    cuts = []  # (cut_start, cut_end, insert_dur)  (cut_start == cut_end -> pure insertion)
    for i in range(n - 1):
        e_end, s_start = times[i][1], times[i + 1][0]
        gap = s_start - e_end
        li, pos = token_line[i + 1]
        allowed = pauses.get(li, 0.12) if pos == 0 else 0.12
        keep_tail = min(0.06, allowed * 0.4)
        keep_head = min(0.05, allowed * 0.35)
        rest = max(0.0, allowed - keep_tail - keep_head)
        if gap > allowed + 0.015:
            cut_s = e_end + keep_tail
            cut_e = s_start - keep_head
            if cut_e - cut_s >= 0.02:
                cuts.append((cut_s, cut_e, rest))
    # designed pauses before sentences that the take reads too tightly: pad with silence after the
    # previous word's tail (mid-sentence gaps are only ever capped, never padded)
    for li, allowed in pauses.items():
        idx = next(k for k, (l2, pos) in enumerate(token_line) if l2 == li and pos == 0)
        if idx == 0:
            continue
        gap = times[idx][0] - times[idx - 1][1]
        if gap < allowed - 0.015:
            keep_tail = min(0.06, allowed * 0.4)
            pt = times[idx - 1][1] + min(keep_tail, max(0.0, gap) * 0.6)
            cuts.append((pt, pt, allowed - gap))
    cuts.sort(key=lambda c: c[0])
    if os.environ.get("VO_DEBUG"):
        for c in cuts:
            print("  CUT %.3f -> %.3f keep %.3f ins %.3f" % (c[0], c[1], c[1] - c[0], c[2]))
    # build pieces inside A..B; cuts are in time order
    pieces = []  # (src_s, src_e, zeros_after)
    cur = A
    for cs, ce, ins in cuts:
        cs, ce = max(cur, cs), max(cur, ce)
        if ce < cs:
            ce = cs
        if ce > B:
            break
        pieces.append((cur, cs, ins))
        cur = ce
    pieces.append((cur, B, 0.0))

    assembled = array.array("f")
    mapping = []  # for each piece: (src_s, src_e, out_start, ins_after)
    for s, e, ins in pieces:
        out_start = len(assembled)
        i0, i1 = int(s * SR), int(e * SR)
        assembled.extend(src[i0:i1])
        if ins > 0:
            assembled.extend(array.array("f", [0.0]) * int(ins * SR))
        mapping.append((s, e, out_start / SR, ins))

    def raw_to_out(t):
        for s, e, o, ins in mapping:
            if t <= e + 1e-9:
                return o + max(0.0, t - s)
        s, e, o, ins = mapping[-1]
        return o + max(0.0, t - s)

    out_times = [(raw_to_out(t0), raw_to_out(t1)) for t0, t1 in times]
    asm_wav = os.path.join(tmp, "assembled.wav")
    write_wav(asm_wav, assembled)
    total_words = n
    target = total_words / wpm * 60.0
    out_dur = len(assembled) / SR
    factor = out_dur / target
    factor = max(0.7, min(1.5, factor))
    final_wav = os.path.join(ep, "audio", "vo_test.wav" if test else "vo.wav")
    subprocess.run([FFMPEG, "-y", "-v", "error", "-i", asm_wav, "-filter:a", f"atempo={factor:.5f}", "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s16le", final_wav], check=True)
    final_dur = out_dur / factor
    words_out = []
    for i, (w, (li, pos)) in enumerate(zip(ref_tokens, token_line)):
        t0, t1 = out_times[i]
        words_out.append({"i": i, "w": w, "t0": round(t0 / factor, 3), "t1": round(t1 / factor, 3), "line": f"l{li}"})
    tl = {"dur": round(final_dur, 3), "film_dur": round(final_dur + 0.2, 3), "lines": lines, "words": words_out}
    if not test:
        with open(os.path.join(ep, "timeline.json"), "w", encoding="utf-8") as f:
            json.dump(tl, f, ensure_ascii=False, indent=1)
    print(f"assembled {out_dur:.2f} s -> atempo {factor:.4f} -> final {final_dur:.2f} s ({total_words} words, {total_words / (final_dur / 60):.1f} wpm), cuts {len(cuts)}")

    # ---- checks ----
    chk = transcribe(final_wav)
    rc = [x[0] for x in canon(ref_tokens)]
    hc = [x[0] for x in canon([w["w"] for w in merge_splits(ref_tokens, chk["words"])])]
    sm2 = difflib.SequenceMatcher(a=rc, b=hc, autojunk=False)
    print(f"CHECK transcript similarity {sm2.ratio():.4f} (need >= 0.99); heard {len(hc)} vs ref {len(rc)}")
    for tag, i1, i2, j1, j2 in sm2.get_opcodes():
        if tag != "equal":
            print("  DIFF", tag, "ref:", " ".join(rc[i1:i2]) or "-", "| heard:", " ".join(hc[j1:j2]) or "-")
    with wave.open(final_wav, "rb") as w:
        data = array.array("h")
        data.frombytes(w.readframes(w.getnframes()))
    rms = []
    for li in range(1, len(lines) + 1):
        ws = [x for x in words_out if x["line"] == f"l{li}"]
        a0, a1 = int(ws[0]["t0"] * SR), int(ws[-1]["t1"] * SR)
        seg = data[max(0, a0):min(len(data), a1)]
        s = sum(x * x for x in seg) / max(1, len(seg))
        rms.append((li, 20 * math.log10((s ** 0.5) / 32768.0 + 1e-9)))
    mean = sum(r[1] for r in rms) / len(rms)
    for li, db in rms:
        flag = "  <-- WEAK" if db < mean - 6 else ("  <-- LOUD" if db > mean + 4 else "")
        print(f"  line l{li}: {db:6.1f} dBFS ({db - mean:+.1f}){flag}")


if __name__ == "__main__":
    main()
