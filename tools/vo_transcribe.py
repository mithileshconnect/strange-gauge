"""Transcribe an audio file with word timestamps (faster-whisper, global Python 3.12).

Audio is decoded by ffmpeg to 16 kHz mono float32 (faster-whisper's own av decode is broken with av 19).
Usage:
    python tools/vo_transcribe.py <audio> <out.json>
"""
import json
import subprocess
import sys

import numpy as np
from faster_whisper import WhisperModel

FFMPEG = r"C:\Users\User\.stacher\ffmpeg.exe"


def decode_16k(path):
    raw = subprocess.run([FFMPEG, "-v", "error", "-i", path, "-ar", "16000", "-ac", "1", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def transcribe(path):
    audio = decode_16k(path)
    model = WhisperModel("base.en", device="cpu", compute_type="int8")
    segments, info = model.transcribe(audio, word_timestamps=True, beam_size=5, vad_filter=False)
    words, parts = [], []
    for seg in segments:
        parts.append(seg.text.strip())
        for w in seg.words or []:
            words.append({"w": w.word.strip(), "t0": round(float(w.start), 3), "t1": round(float(w.end), 3), "p": round(float(w.probability), 3)})
    return {"duration": round(float(info.duration), 3), "text": " ".join(parts), "words": words}


if __name__ == "__main__":
    res = transcribe(sys.argv[1])
    with open(sys.argv[2], "w", encoding="utf-8") as f:
        json.dump(res, f, ensure_ascii=False, indent=1)
    print("duration", res["duration"], "words", len(res["words"]))
    print("text:", res["text"])
