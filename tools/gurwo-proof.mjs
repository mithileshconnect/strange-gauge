// Gate B evidence from the local render. Pixel motion is a review cue, not camera telemetry.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {roomHash} from './gurwo-set-hash.mjs';
const ff=args=>execFileSync('ffmpeg',['-v','error','-nostdin',...args],{maxBuffer:128*1024*1024});
const at=x=>Number(x.toFixed(3));
export function voiceAudit(file){
 const p=ff(['-i',file,'-vn','-ac','1','-ar','16000','-f','s16le','-']),db=[];
 for(let i=0;i+320<=p.length;i+=320){
   let a=0;for(let j=i;j<i+320;j+=2)a+=(p.readInt16LE(j)/32768)**2;
   db.push(10*Math.log10(a/160+1e-12))
 }
 const split=[];
 for(let i=4;i<db.length-4;i++){
  if(db[i]>-70)continue;
  let j=i;while(j<db.length&&db[j]<=-70)j++;
  const a=Math.max(...db.slice(i-4,i)),b=Math.max(...db.slice(j,j+4));
  if(j-i>=32&&j<db.length-4&&Math.min(a,b)>-35&&db[i-1]>-48&&db[j]>-48)
   split.push([i/100,j/100]);
  i=j;
 }
 return split
}
// Inspect the actual mux as well as the clean voice. Codec delay or a different
// preview mix may lower correlation, so only obvious missing audio blocks review.
export function compareMix(master,video){
 const decode=file=>ff(['-i',file,'-vn','-ac','1','-ar','8000','-f','s16le','-']);
 const a=decode(master),b=decode(video),windows=[],missing=[],changed=[];
 for(let i=0;i+4000<=Math.min(a.length,b.length);i+=4000){
   let aa=0,bb=0,ab=0;
   for(let j=i;j<i+4000;j+=2){const x=a.readInt16LE(j),y=b.readInt16LE(j);aa+=x*x;bb+=y*y;ab+=x*y}
   const db=z=>at(10*Math.log10(1e-12+z/(2000*32768**2)));
   const t=i/16000,l=db(aa),r=db(bb),corr=at(ab/Math.sqrt(Math.max(1,aa*bb)));
   if(l>-36&&r<-67)missing.push(t);
   else if(l>-36&&(corr<.65||Math.abs(l-r)>7))changed.push(t);
   windows.push({t,master:l,mux:r,corr});
 }
 return {windows,missing,changed}
}
export function inspectSpeech(dir,tl,d){
 const hard=[],notes=[];
 const voice=path.join(dir,'audio','vo.wav');
 if(!fs.existsSync(voice))return {hard:['Missing timed voice.'],notes};
 for(const [a,b] of voiceAudit(voice))hard.push('Possible word split by inserted silence '+a+'–'+b+'s. Listen to the dry take and rejoin before stretching a pause.');
 for(const [i,w] of tl.words.entries()){
  if(w.t1<=w.t0||!isFinite(w.t1-w.t0))hard.push('Invalid word timing at '+i);
  if(w.t1-w.t0<.033&&w.w.replace(/[^a-zA-Z]/g,'').length>=4)notes.push('Check short word '+i+' '+w.w+' at '+w.t0+'s');
 }
 for(const q of d.quotes||[]){
  const a=tl.words[q.first]?.t0,b=tl.words[q.last]?.t1;
  if(!(b>a)){hard.push('Invalid dialogue bounds for '+q.actor);continue}
  const shots=(d.shots||[]).filter((s,i)=>s.at<b&&(d.shots[i+1]?.at??Infinity)>a);
  if(!shots.some(s=>s.focus===q.actor||s.focus==='both')&&!q.offscreenReason)notes.push(q.actor+' '+at(a)+'s voice without a speaker shot. Show the cause, or explain the offscreen choice.');
 }
 return {hard,notes}
}
export function proof(dir,d,tl,movie){
 if(!movie||!fs.statSync(movie,{throwIfNoEntry:false})?.isFile())throw Error('Supply the complete mixed preview path after the slug.');
 const video=path.resolve(movie),slug=path.basename(dir),out=path.join('qc',slug,'proof');
 fs.mkdirSync(out,{recursive:true});
 const meta=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',video]));
 const v=meta.streams.find(s=>s.codec_type==='video'),sound=meta.streams.find(s=>s.codec_type==='audio');
 if(!v||!sound)throw Error('Preview needs both picture and sound.');
 const {hard,notes}=inspectSpeech(dir,tl,d),expected=tl.film_dur||tl.dur||tl.words.at(-1)?.t1;
 const mix=path.join(dir,'audio','mix.wav'),soundCheck=fs.existsSync(mix)?compareMix(mix,video):null;
 if(soundCheck?.missing.length)hard.push('The exported preview is silent over active mixed sound at '+soundCheck.missing.slice(0,6).join(', ')+'s. Check the audio track and alignment.');
 if(soundCheck?.changed.length)notes.push('Inspect '+soundCheck.changed.length+' quarter-second windows differing from audio/mix.wav, beginning at '+soundCheck.changed.slice(0,5).join(', ')+'s. Check for an older mix or an offset.');
 if(!soundCheck)notes.push('No audio/mix.wav to compare with the export. Listen for missing or shifted sound.');
 const fps=v.avg_frame_rate.split('/').map(Number).reduce((a,b)=>a/b);
 if(!Number.isFinite(fps)||fps<=0)throw Error('No frame rate');
 if(Math.abs(fps-30)>.1)hard.push('Expected 30 fps.');
 if(Math.abs(+v.duration-expected)>.09||Math.abs(+sound.duration-expected)>.10)hard.push('Use the whole episode, with the mix through the last frame.');
 const pixels=ff(['-i',video,'-an','-vf','scale=72:128:flags=area,format=gray','-fps_mode','passthrough','-f','rawvideo','-']);
 const N=72*128,count=pixels.length/N,rows=[];
 if(!Number.isInteger(count)||Math.abs(count/fps-expected)>.09)hard.push('Decoded frame count differs from the plan.');
 let freeze=0,low=0;
 for(let i=0;i<count;i++){
  let diff=0,y=0,clip=0,n=0;
  for(let j=0;j<N;j++){
    const a=pixels[i*N+j];y+=a;clip+=a>249;
    if(i&&(j<72*81||j>=72*99)){diff+=Math.abs(a-pixels[(i-1)*N+j]);n++}
  }
  const delta=diff/Math.max(1,n);
  rows.push([i,at(i/fps),at(delta),at(y/N),at(clip/N)]);
  freeze=delta<.11?freeze+1:0;low=delta<3.25?low+1:0;
  if(freeze===20)notes.push('Nearly frozen picture at '+at((i-19)/fps)+'s. Verify the hold.');
  if(low===76)notes.push('Low screen change from '+at((i-75)/fps)+'s. Look for a held composition or an intentional listening beat.');
 }
 const jumps=[];
 for(let i=1;i<count-1;i++){
   const a=rows[i-1],b=rows[i],c=rows[i+1],dip=Math.min(a[3],c[3])-b[3];
   if(dip>48&&b[3]<35)hard.push('Single-frame dark flash near '+b[1]+'s');
   if(b[2]>20&&b[2]>1.9*Math.max(a[2],c[2],1))jumps.push(b[1])
 }
 const places=d.world?.places||[d.world||{}],cues=[0,.65,1.8,3.5,5.25];
 for(const s of [...d.shots||[],...d.flow?.joins||[]]){
   if(Number.isFinite(s.at))cues.push(s.at-.13,s.at+.14)
 }
 for(const q of d.quotes||[]){const w=tl.words[q.first];if(w)cues.push(w.t0+.11)}
 for(const t of jumps){
   cues.push(t-1/fps,t,t+1/fps);
   if(![...d.shots||[],...d.flow?.joins||[]].some(s=>Math.abs(t-s.at)<.15))
    notes.push('Isolated screen change at '+t+'s away from a planned transition. Inspect the adjacent frames for an action, flash or accidental cut.');
 }
 cues.push(expected-.18);
 const frames=[...new Set(cues.filter(t=>t>=0&&t<expected).map(t=>Math.min(count-1,Math.round(t*fps))))].sort((a,b)=>a-b);
 const plate=indices=>'select='+indices.map(i=>'eq(n\\,'+i+')').join('+')+',scale=162:288,tile=6x'+Math.ceil(indices.length/6)+':padding=2:color=0x172634';
 ff(['-y','-i',video,'-an','-vf',plate(frames),'-frames:v','1','-q:v','2',path.join(out,'beats.jpg')]);
 const refs=path.join(dir,'refs');
 let comparisons=0;
 for(const [i,p] of places.entries()){
   const f=p?.reference,sec=p?.reviewAt;
   if(!f||path.basename(f)!==f||!/\.(png|jpe?g|webp)$/i.test(f)||!fs.existsSync(path.join(refs,f))||!Number.isFinite(sec)||sec<0||sec>=expected){
    if(!p?.noReferenceReason)hard.push('Location '+(i+1)+' needs world.places[].reference (image filename in refs) and reviewAt (seconds), or noReferenceReason if made without an image.');
    continue
   }
   ff(['-y','-i',path.join(refs,f),'-ss',String(sec),'-i',video,'-filter_complex','[0:v]scale=432:768:force_original_aspect_ratio=decrease,pad=432:768:(ow-iw)/2:(oh-ih)/2[a];[1:v]scale=432:768[b];[a][b]hstack','-frames:v','1','-q:v','2',path.join(out,'location-'+(i+1)+'.jpg')]);comparisons++
 }
 const stamp=roomHash(dir),hash=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
 const report={stamp,video:hash(video),voice:hash(path.join(dir,'audio','vo.wav')),soundCheck,count,fps,comparisons,frames,seconds:frames.map(i=>at(i/fps)),jumps,hard,notes};
 fs.writeFileSync(path.join(out,'frames.csv'),'frame,seconds,screen_change,light,hot_fraction\n'+rows.map(x=>x.join(',')).join('\n'));
 fs.writeFileSync(path.join(out,'proof.json'),JSON.stringify(report,null,2));
 console.log('Gate B evidence',out,count,'frames.',comparisons,'reference pairs. Inspect beats.jpg and each location. Compare the same action in motion with sound.');
 for(const n of notes)console.log('REVIEW',n);
 for(const x of hard)console.error('FIX',x);
 if(hard.length)process.exitCode=1;
 return report
}
