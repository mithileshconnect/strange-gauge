# Episode 1 — Tehachapi Loop (tehachapi-loop)

- 2027-01-01 topic chosen from `topics.md` #1 (score 13)
- 2027-01-01 design.md written (cheaper-path one-paragraph design + shots by beat)
- 2027-01-01 script v1 written
- 2027-01-01 script v2 written (stronger 2-sentence hook, 163 words ≈ 41 s)
- 2027-01-01 **Gate A: approved (script v2, 2027-01-01)** — user supplied the ElevenLabs MP3
- 2027-01-01 voice take v1 received: ElevenLabs "Don - Warm & Expressive Narrator", speed 1.10, stability 50, similarity 75, Multilingual v2; file `audio/vo/take_v1.mp3` (56.5 s raw)
- 2027-01-01 **voice take v1, timeline ok**, similarity 0.9969; the only diff is a Whisper deletion of the article "a" in "a steam engine" (benign ASR artifact; audio verified by acoustic check); final `audio/vo.wav` 40.75 s, 163 words, 240.0 wpm, atempo 1.2629 (raw take ~173 wpm incl. pauses); levels per sentence within ±1.1 dB; `timeline.json` written (`film_dur` 40.95) with acoustic word times and designed pauses: l7 0.24 s, l10 0.20 s, l13 0.24 s, l14 0.16 s; all other gaps 0.09–0.10 s.
  - sentence starts (final timeline): l1 0.06, l2 3.05, l3 5.14, l4 9.46, l5 13.85, l6 17.38, l7 20.01, l8 22.72, l9 25.49, l10 27.13, l11 31.24, l12 33.34, l13 36.84, l14 38.84, end 40.59
  - peak -3.1 dB, mean -22.7 dB (no clipping)
- 2027-01-01 episode scaffolded with `node tools/new-episode.mjs tehachapi-loop` (Rick V1.1 starter: film.js, direction.json, speech.json, core/kit/cast/world, sets/portal+gw_look, props/loco+express+cab; our timeline.json kept)
- 2027-01-01 **visual step: waiting** — direction.json still the starter; renders parked (no renders on this PC). Next non-render work: direction.json + camera plan + film.js; renders only off-PC (Colab MCP after restart) or on the user's go-ahead.
