// CLI for the existing episode workflow. Reads workspace files only.
import fs from 'node:fs';
import {inspectSpeech,proof} from './gurwo-proof.mjs';
import {checkFlow} from './gurwo-flow.mjs';
import {roomHash} from './gurwo-set-hash.mjs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {library} from '../engine/cast/rick.js';
import {perform,FACES} from '../engine/cast/performance.js';
const [cmd,slug,filter='']=process.argv.slice(2);
if(cmd==='list'){
 const keys={...library,face:Object.keys(FACES)};
 if(!keys[slug])throw Error('Choose '+Object.keys(keys).join(', '));
 console.log(keys[slug].filter(k=>k.toLowerCase().includes(filter.toLowerCase())).join(' '));process.exit()
}
if(!/^[a-z0-9][a-z0-9._-]*$/i.test(slug||'')||!['check','refs','voice','review','proof'].includes(cmd))throw Error('Usage: node tools/gurwo.mjs check|refs|voice|review|proof SLUG or list hair|outfit|face|hat|piece|accent FILTER');
const dir=path.join('episodes',slug),file=f=>path.join(dir,f),read=f=>JSON.parse(fs.readFileSync(file(f),'utf8').replace(/^\uFEFF/,''));
const d=read('direction.json'),tl=read('timeline.json'),dur=tl.film_dur||tl.dur||tl.words.at(-1).t1;
const alerts=[],checks=[],wins=[],fail=s=>checks.push(s);
function run(binary,args){
 const p=spawnSync(binary,args,{stdio:'inherit'});if(p.error)throw p.error;if(p.status)process.exit(p.status)
}
if(cmd==='voice'){
 if(d.quotes.length===0){fs.writeFileSync(file('speech.json'),'{}');console.log('Narration only. Removed lip cues.');process.exit()}
 const bin=process.platform==='win32'?'.venv/Scripts/python.exe':'.venv/bin/python';
 run(fs.existsSync(bin)?bin:'python',['tools/gurwo-voice.py',dir]);process.exit()
}
if(cmd==='refs'){
 const refs=file('refs');fs.mkdirSync(refs,{recursive:true});
 const w=d.world,places=w.places||[w];
 const prompts=places.map((p,i)=>{
  for(const k of ['place','action','era','camera','light','foreground','middle','back','continuity'])if(!p[k]?.trim())throw Error('Missing world field '+k);
  const base=['Painted stylized 3D environment concept for a vertical 9:16 short. Empty set, no characters, lettering, UI or watermark.',
   p.era+', '+p.place+'. Make space for this action — '+p.action+'.',
   'Composition — '+p.camera+'. Foreground — '+p.foreground+'. Midground — '+p.middle+'. Distance — '+p.back+'.',
   'Light the action with '+p.light+'. Show the source or a clear clue to its position. Model the core, the pool where it lands, a contact shadow and its falloff. Leave some surfaces outside the pool. Preserve texture in the highlights.',
   'Source and receiver — '+(p.practical||w.practical||'Choose what belongs here. Use real openings and cast a shaped shadow in daylight. Keep any lamp spill local. A faint shaft only in dusty air')+'.',
   'Palette — '+(p.palette||w.palette||'one dominant hue, a quieter contrasting bounce and one small accent on the story prop')+'.',
   'Camera path — '+(p.path||w.path||'Show the near edge, subject and destination in depth. Leave clear space for the lens to travel')+'.',
   'Entry and exit — '+(p.join||w.join||'Keep a recognizable landmark in view across the move and avoid clutter along the sightline')+'.',
   'Show the actual wide-to-close route and a clear horizon. Give the foreground physical joints, bevels and contact shadows. Reserve one distinct landmark in each depth plane. Preserve texture in sun and shade. Wind, water and foliage should have different scales and shapes. Keep the listener visible at the far end of the move.',
   'Close detail — '+(p.detail||w.detail||'two traces of recent work near the action, a worn edge and a material change that catches light')+'.',
   'Use simple solid shapes ready to rebuild in Three.js, a layered view through any opening, varied silhouettes, painted color and broken gloss. Group fine texture near the focal object. Keep the background quiet, thin lines selective and edges crisp. Avoid global bloom, stock clutter and photographic noise.',
   'Continuity — '+p.continuity+'. Leave space for faces and moving limbs. Keep the lower caption area quiet. Show real construction and the clearance needed for the action.'].join(' ');
  return ['## Location '+(i+1)+' · '+p.place,'### Establishing frame',base,'### Reverse view with the approved anchor attached','Keep the materials, layout and light fixed in world space. Place the camera across the action and expose the unseen side of the set. Reverse the screen direction of the light where appropriate. '+base.replace(/Composition — .*?Foreground — /,'Original foreground — '),'### Prop sheet','Use the same anchor. Show the hero prop before and after this action — '+p.action+'. Show hinge, contact points, wear and scale. Neutral background, front and side views, no people.'].join('\n\n')
 });
 fs.writeFileSync(path.join(refs,'gemini.md'),prompts.join('\n\n'));console.log('Prepared '+prompts.length+' location briefs. No network calls.');process.exit()
}
if(read('style.json').cast?.style!=='rick'||d.renderer!=='three')fail('Need the Rick cast and Three.js');
if(d.starter)alerts.push('The railway starter is still active. Replace its story, action and timing before delivery.');
if(Object.hasOwn(d.cast,'_inputs'))fail('Reserved ID _inputs');
if(!Object.keys(d.cast).length)fail('Empty cast');
const voices=read('speech.json'),seen=new Set();
for(const [id,a] of Object.entries(d.cast)){
 if(!a.name||seen.has(a.name))fail('Missing or duplicate cast name '+id);seen.add(a.name);
 for(const [key,values] of Object.entries({hair:[a.hair],outfit:[a.outfit],hat:a.hat?[a.hat]:[],piece:a.pieces||[],accent:a.accents||[]}))
  for(const x of values)if(!library[key].includes(x))fail(id+' unknown '+key+' '+x);
 perform(a.faces);
 const gaps=[];
 for(let j=0;j<a.faces.length;j++){
  const [t,name]=a.faces[j],end=a.faces[j+1]?.[0]??dur;
  if(t<0||t>dur)fail(id+' key outside film at '+t);
  if(end-t>2.2||name===a.faces[j+1]?.[1])gaps.push(t+'s')
 }
 if(a.faces[0][0]!==0)alerts.push(id+' needs an initial face at zero');
 if(gaps.length)alerts.push(id+' inspect long or repeated holds at '+gaps.join(', ')+'. Give the listener a thought or keep the hold if the joke needs it.');
 else wins.push(id+' has '+a.faces.length+' expression cues across '+dur.toFixed(2)+' seconds');
}
if(!d.shots?.length||d.shots[0].at!==0)fail('Opening shot missing');
for(const [i,s] of d.shots.entries()){
 if(!s.reason?.trim()||!s.focus?.trim()||!Number.isFinite(s.at)||s.at>=dur||i&&s.at<=d.shots[i-1].at)fail('Missing motivation or invalid shot '+i);
}
for(const q of d.quotes){
 const a=tl.words[q.first],b=tl.words[q.last],v=voices[q.actor];
 if(!d.cast[q.actor]||!a||!b||!Number.isInteger(q.first)||!Number.isInteger(q.last)||q.last<q.first||!v?.some(([t,o])=>t>=a.t0&&t<b.t1&&o>.1))fail('Check speaker, vocal energy or word bounds for '+JSON.stringify(q))
}
for(const [id,track] of Object.entries(voices)){
 if(id==='_inputs')continue;
 if(!Array.isArray(track)||track.some((v,i)=>!Array.isArray(v)||v.length!==4||!v.every(Number.isFinite)||i&&track[i-1][0]>=v[0]))fail('Invalid speech samples for '+id);
 else if(track.length&&!d.quotes.some(q=>q.actor===id))fail('Unassigned speech for '+id+'. Recompile voice, or reset speech.json to {} for narration only.');
}
if(d.quotes.length){
 const hashes=voices._inputs;
 for(const f of ['timeline.json','audio/vo.wav','direction.json'])if(!fs.existsSync(file(f))||hashes?.[f]!==createHash('sha256').update(fs.readFileSync(file(f))).digest('hex'))fail('Speech inputs changed or missing. Check '+f+' and rebuild with the voice command.');
}
if(cmd==='proof'){
 if(checks.length){console.error(checks.join('\n'));process.exit(1)}
 proof(dir,d,tl,filter);process.exit(process.exitCode||0)
}
if(cmd==='review'&&d.quotes?.length){
 const report=inspectSpeech(dir,tl,d);checks.push(...report.hard);alerts.push(...report.notes)
}
if(!fs.existsSync(file('refs/REVIEW.md')))alerts.push('No location comparison yet. Check five visible landmarks and match lighting, occlusion and prop scale.');
if(cmd==='review'){
 checkFlow(dir,d);
 const root=path.join('qc',slug,'light');
 const latest=path.join(root,'latest.txt');
 const pass=fs.existsSync(latest)?fs.readFileSync(latest,'utf8').trim():'';
 const report=path.join(root,pass,'review.json');
 const rerun='Run node tools/gurwo-room.mjs '+slug+' --scale 2 and inspect the three rows.';
 if(!/^pass-[A-Za-z0-9_-]+$/.test(pass)||!fs.existsSync(report))alerts.push('Lighting comparison missing. '+rerun);
 else {
  const r=JSON.parse(fs.readFileSync(report,'utf8'));
  if(r.stamp!==roomHash(dir))alerts.push('Lighting comparison predates scene edits. '+rerun);
  else{
   const sheet=path.join(root,pass,'comparison.jpg');
   if(!fs.existsSync(sheet))alerts.push('Missing comparison sheet. '+rerun);
   else wins.push('Light comparison '+sheet+' ('+r.query+')');
   if(!r.lookcheck)alerts.push('Inspect the light and material check before delivery.');
   if(r.times.length<3||Number(new URLSearchParams(r.query).get('s'))<2)alerts.push('Inspect at least three full-size compositions. '+rerun);
   for(const flag of r.review)alerts.push(flag)
  }
 }
}
console.log([...wins.map(s=>'CUE  '+s),...alerts.map(s=>'REVIEW  '+s),...checks.map(s=>'FIX  '+s)].join('\n'));
if(checks.length)process.exit(1);
if(cmd==='review'){
 if(d.starter)throw Error('Replace the example and remove starter from direction.json before review.');
 for(const test of ['--camcheck','--framecheck'])run(process.execPath,['tools/render.mjs',file('index.html'),'--q','s=.5&sm=1024',test,'--strict']);
}
