// Story-time controls. Seconds are absolute on the finished voice timeline.
import {EX,expr,sst,blink,bump} from './figure.js';
export const FACES={...EX,
  earned:{...EX.proud,open:.47,mouthX:.68,smile:1,browAsym:.27},
  tell:{...EX.think,lookY:-.32,lookX:-.94,mw:.08},
  cover:{...EX.grin,open:.97,smile:.75,mw:.24,teeth:1,mopen:.2,browA:1,browAsym:.89,sweat:.43},
  freeze:{...EX.surprise,mopen:.025,mw:.072},
  exhale:{...EX.puff,pinch:.9,sweat:0},
  doze:{...EX.calm,blink:1,mw:.086,mopen:.04},
  snore:{...EX.calm,blink:1,mopen:.86,mw:.14},
  alert:{...EX.think,lookY:.1,lookX:0,open:1,wide:.28,mopen:.13},
 dry:{...EX.deadpan,open:.34,browAsym:.6,smile:-.32},
  delighted:{...EX.grin,squint:1,browY:.025}, shock:{...EX.surprise,mopen:1,mw:.22,wide:1.4},
  doubt:{...EX.think,open:.43,lookY:0,lookX:-.28,smile:-.5,browAsym:1},
  wince:{...EX.strain,teeth:2,mw:.29,mopen:.55}, sheepish:{...EX.smug,lookX:-.65,smile:.45,sweat:1}};
const mix=(x,y,u)=>x+(y-x)*u;
export function speech(samples,t){
 let a=0,b=samples.length-1;
 if(b<1||t<samples[0][0]||t>samples[b][0])return null;
 while(b-a>1){let m=(a+b)>>1;if(t>=samples[m][0])a=m;else b=m}
 const x=samples[a],y=samples[b],u=(t-x[0])/(y[0]-x[0]);
 return x.slice(1).map((v,i)=>mix(v,y[i+1],u));
}
export function perform(keys,{seed=1,voice=[],blinks=[]}={}){
 if(!keys?.length)throw Error('Character needs an opening expression');
 const frames=keys.map(([at,name,d=.21],i)=>{
   if(!Number.isFinite(at)||!(d>0)||!Number.isFinite(d)||i&&at<=keys[i-1][0])throw Error('Invalid expression timing at '+at);
   if(typeof name==='string'&&!Object.hasOwn(FACES,name))throw Error('Unknown expression '+name);
   return {at,e:expr(typeof name==='string'?FACES[name]:name),d:Math.min(d,(keys[i+1]?.[0]??Infinity)-at)};
 });
 return t=>{
   let i=0;while(i<frames.length-1&&frames[i+1].at<=t)i++;
   const {e,at,d}=frames[i],prev=frames[Math.max(0,i-1)].e,u=i?(t-at)/d:1,E={};
   for(const k in e){
     const a=/^brow|look/.test(k)?0:/^m|smile|teeth|tongue/.test(k)?.22:.1;
     E[k]=mix(prev[k]??e[k],e[k],sst(a,.77+a,u));
   }
   E.blink=Math.max(E.blink,...blinks.map(x=>bump(t,x,x+.123)),(1-sst(0,.35,E.wide))*(1-sst(0,.35,E.squint))*blink(t,seed,3.1));
   const v=speech(voice,t);
   if(v){const [open,width,weight]=v;
    E.smile*=1-.72*weight;E.mouthX*=1-.38*weight;E.mopen=mix(E.mopen,open,weight);E.mw=mix(E.mw,width,weight);
    E.teeth=mix(E.teeth,.85,weight);E.tongue=mix(E.tongue,1,weight);
   }
   return {E,sq:1-.047*bump(u,0,.46)+.028*bump(u,.46,1)};
 }
}
// C1 Hermite, limited at reversals to avoid overshoot. Camera or actor controls.
export function glide(rows){
 if(!rows.length||rows.some((r,i)=>r.length!==rows[0].length||!r.every(Number.isFinite)||i&&r[0]<=rows[i-1][0]))throw Error('Bad glide keys');
 const slope=(i,j)=>(rows[i+1][j]-rows[i][j])/(rows[i+1][0]-rows[i][0]);
 const vel=rows.map((r,i)=>r.map((_,j)=>{
   if(!i||i===rows.length-1)return 0;
   const a=slope(i-1,j),b=slope(i,j);return a*b>0?2*a*b/(a+b):0;
 }));
 return t=>{
  if(t<=rows[0][0])return rows[0].slice(1);
  if(t>=rows.at(-1)[0])return rows.at(-1).slice(1);
  let i=0;while(t>rows[i+1][0])i++;
  const a=rows[i],b=rows[i+1],d=b[0]-a[0],u=(t-a[0])/d;
  return a.map((x,j)=>mix(x,b[j],u*u*(3-2*u))+d*u*(1-u)*((1-u)*vel[i][j]-u*vel[i+1][j])).slice(1)
 }
}

