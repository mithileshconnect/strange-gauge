#!/usr/bin/env node
// tools/export-hd.mjs: picture + sound in the HD colour standard, run from the workspace root:
//   node tools/export-hd.mjs episodes/<slug>/out/picture.mp4 episodes/<slug>/audio/mix.wav episodes/<slug>/out/base.mp4
// render.mjs writes full-range BT.601 (it encodes JPEG frames). Players and YouTube expect BT.709 limited range for HD; without the conversion they may show other colours and contrast.
// --preview = a rehearsal for the director before that: the name of the file must say preview or animatic, and it is no delivery.
import { spawnSync } from 'node:child_process';
const args = process.argv.slice(2), preview = args.includes('--preview'), [pic, mix, out] = args.filter(a => a !== '--preview'); if (!out) { console.error('usage: node tools/export-hd.mjs picture.mp4 mix.wav out.mp4'); process.exit(2); }
const probe = f => JSON.parse(spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=color_range,color_space', '-of', 'json', f], { encoding: 'utf8' }).stdout || '{}').streams?.[0] ?? {}, p = probe(pic);
if (p.color_range !== 'pc') { console.error(`${pic} is not a full-range render.mjs picture (range ${p.color_range ?? 'unknown'}, matrix ${p.color_space ?? 'unknown'}): converting it would shift the colours. Nothing was written.`); process.exit(1); }
if (preview) { if (!/preview|animatic/i.test(out.split(/[\\/]/).at(-1))) { console.error('--preview is for rehearsals: call the file …preview… or …animatic…. Nothing was written.'); process.exit(1); } console.log('PREVIEW: not checked, not for delivery'); }
const tag = ['-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709'];
const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', pic, '-i', mix, '-map', '0:v', '-map', '1:a', '-vf', 'scale=in_range=pc:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p,setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=bt709',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', ...tag, '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-shortest', '-movflags', '+faststart', out], { stdio: 'inherit' });
if (r.status !== 0) process.exit(1);
 const o = probe(out); console.log(`${out}: range ${o.color_range}, matrix ${o.color_space}`);
