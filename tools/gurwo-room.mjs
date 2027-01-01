// Compare matching frames before committing to a full render. This never modifies episode files.
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync,execFileSync} from 'node:child_process';
import {roomHash} from './gurwo-set-hash.mjs';
const [slug,...args]=process.argv.slice(2);
function opt(k,d){const i=args.indexOf('--'+k);return i<0?d:args[i+1]}
if(!/^[a-z0-9][a-z0-9_.-]*$/i.test(slug||''))throw Error('node tools/gurwo-room.mjs SLUG [--times 0.25,1.8,4.6] [--q hour=dusk] [--scale 1]');
const ep=path.join('episodes',slug),read=f=>JSON.parse(fs.readFileSync(path.join(ep,f),'utf8').replace(/^\uFEFF/,''));
const tl=read('timeline.json'),plan=read('direction.json');
const end=tl.film_dur||tl.dur||tl.words.at(-1).t1;
const beats=plan.shots.map((s,i)=>(s.at+(plan.shots[i+1]?.at??end))*.5);
const heads=beats.length>=3?[beats[0],beats[Math.floor((beats.length-1)*.5)],beats.at(-1)]:[.12*end,.5*end,.85*end];
const times=opt('times',heads.join(',')).split(',').map(t=>Number(t.trim()));
if(times.length<1||times.length>8||times.some(t=>!(t>=0&&t<end)))throw Error('Use one to eight times within this film in seconds.');
const names=times.map(t=>'t'+t.toFixed(2)+'.jpg');
if(new Set(names).size!==names.length)throw Error('Choose distinct frames.');
const root=path.join('qc',slug,'light');
const stamp=roomHash(ep);
fs.mkdirSync(root,{recursive:true});
const run=fs.mkdtempSync(path.join(root,'pass-'));
const scale=Number(opt('scale',1));if(!(scale>=.25&&scale<=2))throw Error('Scale must be 0.25 to 2');
const query=new URLSearchParams(opt('q',''));
for(const k of ['m','t','t0','t1','c','w','h','ink','practicals'])query.delete(k);
query.set('s',String(scale));query.set('sm',scale>=1?'2048':'1024');query.set('sh','.7');query.set('nocap','1');query.set('mb','1');
const modes=[['lit',''],['unlit','&practicals=0'],['no-ink','&ink=0']];
const checked=[];
for(const [label,off] of modes){
 const dir=path.join(run,label);
 const p=spawnSync(process.execPath,['tools/render.mjs',path.join(ep,'index.html'),'--q',query.toString()+off,'--stills',times.join(','),'--dir',dir,'--ready','900'],{stdio:'inherit'});
 if(p.status!==0)throw Error(p.error||'Render failed in '+label);
 const list=names.map(f=>path.join(dir,f));checked.push(list)
}
const rgb=file=>execFileSync('ffmpeg',['-v','error','-i',file,'-vf','scale=216:384','-pix_fmt','rgb24','-f','rawvideo','-'],{maxBuffer:2**20});
const report={stamp,times,query:query.toString(),order:modes.map(([l])=>l),metrics:[],review:[]};
for(let i=0;i<times.length;i++){
 const a=rgb(checked[0][i]),b=rgb(checked[1][i]);let clip=0,changed=0,gain=0,crush=0;
 for(let j=0;j<a.length;j+=3){
   const l=.2126*a[j]+.7152*a[j+1]+.0722*a[j+2];
   const d=l-(.2126*b[j]+.7152*b[j+1]+.0722*b[j+2]);
   clip+=l>249.9;crush+=l<9;changed+=Math.abs(d)>12;gain+=d
 }
 const pct=v=>+(300*v/a.length).toFixed(2),r={time:times[i],brightPercent:pct(clip),deepShadowPercent:pct(crush),changedPercent:pct(changed),meanLightChange:+(gain*3/a.length).toFixed(2)};
 report.metrics.push(r);
 if(r.brightPercent>3)report.review.push(times[i]+'s · Inspect bright areas on the lamp, prop and face.');
 if(r.deepShadowPercent>12)report.review.push(times[i]+'s · Check whether the shadow side lost detail.');
 if(r.changedPercent<1)report.review.push(times[i]+'s · Little lamp contribution. If a source is visible, check its target, range and practicals=0 switch.');
 if(r.changedPercent>85)report.review.push(times[i]+'s · Almost the entire frame changed. Check for a washed-out cast or fill.');
}
const rows=checked.map((list,i)=>{
 const dest=path.join(run,modes[i][0]+'.jpg');
 const stack=list.length===1?'[0:v]scale=288:512[out]':list.map((_,j)=>'['+j+':v]scale=288:512[a'+j+']').join(';')+';'+list.map((_,j)=>'[a'+j+']').join('')+'hstack=inputs='+list.length+'[out]';
 execFileSync('ffmpeg',['-v','error','-y',...list.flatMap(f=>['-i',f]),'-filter_complex',stack,'-map','[out]','-frames:v','1','-q:v','2',dest]);return dest
});
execFileSync('ffmpeg',['-v','error','-y',...rows.flatMap(f=>['-i',f]),'-filter_complex','[0:v][1:v][2:v]vstack=inputs=3','-frames:v','1','-q:v','2',path.join(run,'comparison.jpg')]);
console.table(report.metrics);console.log(report.review.join('\n')||'No numeric flags. Review the images.');
console.log(run+' · comparison.jpg rows show finished lighting, practicals off, and ink off. Check prop contact, clean silhouettes, visible spill and edge highlights by eye.');
const p=spawnSync(process.execPath,['tools/lookcheck.mjs',...checked[0]],{stdio:'inherit'});process.exitCode=p.status??1;
if(roomHash(ep)!==stamp)throw Error('The scene changed during rendering. Compare a new pass.');
report.lookcheck=process.exitCode===0;
fs.writeFileSync(path.join(run,'review.json'),JSON.stringify(report,null,2));
fs.writeFileSync(path.join(root,'latest.txt'),path.basename(run));
