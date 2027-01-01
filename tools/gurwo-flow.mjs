// Local camera and audio review. Thresholds prompt inspection. They are never artistic pass criteria.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const pct=(list,p)=>{const a=list.slice().sort((x,y)=>x-y),i=p*(a.length-1),k=i|0;return a[k]+(a[Math.min(k+1,a.length-1)]-a[k])*(i-k)};
const rd=x=>+x.toFixed(2);
export function compareSound(file,windowSec=3){
 const out=execFileSync('ffmpeg',['-v','error','-i',file,'-t',String(windowSec*2),'-vn','-ac','1','-ar','16000','-f','s16le','-'],{maxBuffer:4e6});
 const db=[];
 for(let i=0;i+3200<=out.length;i+=3200){
  let power=0;for(let j=i;j<i+3200;j+=2)power+=(out.readInt16LE(j)/32768)**2;
  db.push(10*Math.log10(power/1600+1e-10))
 }
 const n=Math.min(Math.round(windowSec*10),Math.floor(db.length/2));
 if(n<6)return {review:'Too short for two windows'};
 const a=db.slice(0,n),b=db.slice(n,n*2),delta=rd(pct(b,.5)-pct(a,.5)),peakDelta=rd(pct(b,.75)-pct(a,.75));
 let idle=0,longest=0;
 for(const x of db.slice(Math.max(0,n-7),n+7)){idle=x<pct(db,.75)-17?idle+.1:0;longest=Math.max(idle,longest)}
 const review=[];
 if(delta < -4||peakDelta < -3)review.push(peakDelta < -3?'Check narration energy and recording level after the hook.':'Check gaps, softer syllables and loss of emphasis before changing gain.');
 if(longest>=.3)review.push('Listen through the low-energy gap around the handoff. Keep purposeful silence.');
 return {secondsPerWindow:n/10,medianDbChange:delta,upperQuartileDbChange:peakDelta,quietSeconds:rd(longest),review}
}
export function cameraReport(rows,cuts=[],joins=[]){
 const review=[],runs=[];let run=[];
 const split=()=>{if(run.length)runs.push(run);run=[]};
 for(let i=1;i<rows.length;i++){
  const a=rows[i-1],b=rows[i],dt=b[0]-a[0];
  if(cuts.some(c=>c.t>a[0]+1e-7&&c.t<=b[0]+1e-7)){split();continue}
  const axis=r=>[r[4]-r[1],r[5]-r[2],r[6]-r[3]],u=axis(a),v=axis(b),d=Math.hypot(...v),k=Math.hypot(...u);
  if(!(d>.04&&k>.04&&dt>0&&b.every(Number.isFinite)))throw Error('Invalid camera or target at '+b[0]);
  const shift=[1,2,3].map(j=>b[j]-a[j]),turn=Math.acos(Math.max(-1,Math.min(1,u.reduce((s,x,j)=>s+x*v[j],0)/k/d)))/dt;
  const speed=Math.hypot(...shift)/dt,zoom=Math.abs(Math.log(Math.tan(b[7]*Math.PI/360)/Math.tan(a[7]*Math.PI/360)))/dt;
  run.push({time:b[0],turn:turn*180/Math.PI,speed,zoom,rate:speed/d+turn+zoom});
 }
 split();
 const peaks=[];
 for(const r of runs){
  const peak=r.reduce((x,y)=>x.rate>y.rate?x:y);
  peaks.push({at:rd(peak.time),turnDegSec:rd(peak.turn),mSec:rd(peak.speed),lensRate:rd(peak.zoom)});
  const spin=r.reduce((x,y)=>x.turn>y.turn?x:y);
  if(spin.turn>18)review.push(rd(spin.time)+'s · Check a fast rotation of '+rd(spin.turn)+' deg/s for lost faces or a passing wall.');
  for(let j=5;j<r.length-5;j++){
   const q=r[j],edge=Math.min(r[j-5].rate,r[j+5].rate);
   if(edge>.24&&q.rate<.12*edge){review.push(rd(q.time)+'s · Near stop between moving keys. Check for an unplanned brake.');j+=10}
  }
 }
 const spans=joins.map(t=>{
  if(!Number.isFinite(t))throw Error('api.joins must list numeric times');
  const q=runs.flat().filter(x=>Math.abs(x.time-t)<.125);
  if(q.length<4||Math.min(...q.map(x=>x.rate))<.04)review.push(t+'s · Inspect motion on both sides of this join.');
  return {t,samples:q.length,min:q.length?rd(Math.min(...q.map(x=>x.rate))):null}
 });
 return {spans,peaks,review}
}
export function reportCamera(rows,cuts,joins){
 const q=cameraReport(rows,cuts,joins);
 console.log('FLOW camera · peak motion by shot '+JSON.stringify(q.peaks)+' · joins '+JSON.stringify(q.spans));
 for(const s of q.review)console.log('REVIEW '+s)
}
export function checkFlow(dir,plan,media,windowSec){
 const warnings=[],cast=Object.values(plan.cast||{}),places=plan.world?.places||[plan.world];
 if(!plan.flow?.bridge)warnings.push('Name the word, action or sound that continues the opening into the explanation in flow.bridge.');
 for(const j of plan.flow?.joins||[]){
  if(!Number.isFinite(j.at)||!j.carry||!j.land)warnings.push('Each transition needs at, carry and land.');
 }
 if(places.length>1&&!(plan.flow?.joins?.length))warnings.push('Multiple places. Plan the handoff, arrival and audio overlap for each change.');
 if(cast.length>1&&!plan.flow?.reactions?.length)warnings.push('Identify the listener, visible cause and delayed response in flow.reactions.');
 if(!media?.length)media=['audio/vo.wav','audio/mix.wav'].map(f=>path.join(dir,f)).filter(f=>fs.existsSync(f));
 if(!media.length)warnings.push('No dry voice or mix file to measure yet.');
 for(const file of media){
  const a=compareSound(file,windowSec);console.log('FLOW '+file+' '+JSON.stringify(a));
 }
 warnings.forEach(x=>console.log('REVIEW '+x));
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [slug,...media]=process.argv.slice(2);
 if(!/^[a-z0-9][a-z0-9_.-]*$/i.test(slug||''))throw Error('Usage: node tools/gurwo-flow.mjs SLUG [audio-or-video ...]');
 const dir=path.join('episodes',slug),plan=JSON.parse(fs.readFileSync(path.join(dir,'direction.json'),'utf8').replace(/^\uFEFF/,''));
 checkFlow(dir,plan,media);
}
