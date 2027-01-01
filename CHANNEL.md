# Channel: Strange Gauge

## Setup
- Date: 2026-12-31   OS: Windows 11 (build 22000, x64)   Claude plan: n/a (OpenCode / DeepSeek agent)   Budget mode: cheaper path (cap: $0 for now; user will pick free voice/music/image routes when those steps arrive)
- Experience: some experience
- Workspace: E:\shorts\my-channel (D:\ is read-only for this account)
- GPU (test render): ANGLE (Intel, Intel(R) HD Graphics 530, Direct3D11)   0.277 s/frame (2 s test, s=1)
- CPU / RAM: Intel Core i3-6100T (2 cores / 4 threads) / 7.9 GB
- Engine: 1.2.1 installed (engine/ + tools/ + look layer gw/look/), caption font Montserrat (OFL) in engine/core/Montserrat.ttf
- Demo shot: pending (qc/demo/demo.mp4)
- Voice: TBD (no ElevenLabs connector in this session; free/manual route to decide)
- Images: TBD (manual/Gemini app by hand is the default, no key)
- Music/SFX: TBD (manual: YouTube Audio Library + CC0 libraries; no Epidemic connector)
- Auto-upload: no (manual upload to YouTube Studio)
- Accepted warnings: C: system disk has ~6.3 GB free (temp files should go to E:); RAM 7.9 GB (previews fine, final renders slower); Remotion not installed (optional; engine draws post layer)

## Niche and audience
- Niche: **Railways & mountain engineering** — the strange, deliberate thing an engineer did to get a train over a mountain, and the clever reason it worked (chosen by the agent at the user's request, 2027-01-01; see `brand/niche_research.md`).
- Audience: curious adults and teens 18–34 who watch "how things work", engineering and near-miss Shorts; global English.
- Red lines: no politics, religion, medicine or real living people.
- Channel name: **Strange Gauge** (chosen by the user 2027-01-01; handles/domain still to be checked by the user).
- Topic list: `topics.md` — 25 topics, 20 reuse the 1905 mountain-railway pack.

## Format promise and tagline
- Promise: **"The strange fix had a clever reason."** (alternatives: "Railways built the hard way — and why it worked." / "Every odd track has a reason.")
- Format: 40–65 s, 9:16, true railway-engineering story with one mechanism and one twist, object planted and paid off.

## Narrator (voice name, id, model, ~240 wpm)
- Route: **manual ElevenLabs** — the user generates the MP3 on elevenlabs.com and drops it into the episode's `audio/vo/take_v1.mp3`.
- Chosen voice: **Don — Warm & Expressive Narrator** (ElevenLabs premade stock voice; user's pick, first MP3 generated 2027-01-01).
- Model and settings from the user's file name: Eleven Multilingual v2 (`b_m2`), speed 1.10 (`sp110`), stability 50 (`s50`), similarity 75 (`sb75`). Plain text only, **no audio tags**.
- Target 240 wpm after processing in `tools/vo.py` (tempo fixed locally; pauses added before sentences 7, 10, 13, 14).

## Look (palette, look card, approved look target path)
- Palette `brand/palette.json`: Signal Red `#D8332B` + Rail Teal `#1E6E78` (main pair), Brass Gold `#F2A93B` (accent), Lantern Cream `#FFE7B8` (warm light), Night Steel `#142235` (cool shadow).
- Look card `brand/look_card.md` + `brand/look_card.png` (moods, 3 props, 3 compositions).
- Approved look target: pending (no renders while parked).

## Character style bible (path: brand/characters.md)
- `brand/characters.md` + `packs/cast/costumes.js` (adds `CHANNEL_CAST` to the engine copy). Cast: Old Driver (`OLD`), Fireman (`FIREMAN`), Young Stoker (`STOKER`), Engineer (`ENGINEER`), Veteran Engineer (`engineer_scarf`), Baron (`TYCOON`), Tunnel Miner (`worker_miner`), Camp Cook (`cook_camp`), Signalman (`driver_green`), Inspector (`GUARD`).
- Rig/costume sheet: pending (renders parked).

## Captions (font, size, position)
- Montserrat ExtraBold (variable, OFL 1.1; `brand/fonts/Montserrat.ttf` + `OFL.txt`), white with thin dark outline and soft shadow, 1–2 words, centred at 69 % of frame height, letter height ~3 % of height, no colour, no emoji.

## Signature (watermark, end card text, end-card sound file the user owns)
- Mark `brand/mark.svg` (loop track + red lamp + gold node); avatar `brand/avatar.png` 800×800; banner `brand/banner.png` 2560×1440 (safe area centre); watermark `brand/watermark.png`.
- Watermark from 3 s in, ~55 % opacity, ≥110 px from side, ≥260 px from top of 1080×1920.
- End card text: "The strange fix had a clever reason." / "Follow for the next one." (`brand/endcard.md`).
- Signature sound: `brand/signature.wav` — original brass-bell chime synthesised in code (`tools/brand_assets.py`), 0.9 s, 44.1 kHz mono; owned by the channel, no third-party recording.

## Upload slot (day/time + time zone)
- TBD.

## Decisions (dated)
- 2026-12-31 Workspace chosen at E:\shorts\my-channel (D:\ read-only), start with niche selector (gurwo-free-niche) after setup.
- 2027-01-01 Rendering parked at the user's request (PC lags badly). Off-PC route: Google Colab via colab-mcp. **Live since 2027-01-01 14:55:** the server had been added to the wrong config file; it now lives in the active Wazi Code config `C:\Users\User\AppData\Roaming\wazi-code\engine\config\opencode\opencode.jsonc`; connection true, notebook tools unlocked; runtime is CPU-only (2 vCPU, 13.6 GB RAM, node 22, ffmpeg/git present, no GPU). No renders until the user says so.
- 2027-01-01 Niche chosen: Railways & mountain engineering (agent pick, user delegated).
- 2027-01-01 Brand kit v1 drafted in code: palette, look card, mark/avatar/banner/watermark, end card, characters, signature sound, 25 topics.
- 2027-01-01 Channel name chosen by the user: **Strange Gauge** (assets regenerated with the new name).
- 2027-01-01 Episode 1 `episodes/tehachapi-loop` design + script v1 written; Gate A awaiting approval. Voice: manual ElevenLabs MP3 from the user (recommended voice George).
