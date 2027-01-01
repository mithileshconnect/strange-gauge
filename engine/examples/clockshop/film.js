import {actor} from './cast/rick.js';
import {stand,sst,bump} from './cast/figure.js';
import {perform,glide} from './cast/performance.js';
import {workshop} from './sets/clockshop.js';
const get=async path=>(await fetch(new URL(path,import.meta.url))).json();
export async function build(ctx){
 const [plan,speech]=await Promise.all([get('direction.json'),get('speech.json')]);
 const [o,m]=await Promise.all(['otto','mae'].map(id=>actor(ctx,plan.cast[id],{cw:2.12,ch:2.92,maxPx:3180})));
 const play=(id,seed)=>perform(plan.cast[id].faces,{seed,voice:speech[id]});
 const otto=play('otto',3),mae=play('mae',7),tick=await workshop(ctx);
 const paths=[
 glide([[0,-.91,1.43,1.96,-.48,1.49,0,43],[.78,-.53,1.44,2.17,-.386,1.436,0,44],[1.5,-.23,1.29,2.4,-.19,1.21,.29,44]]),
 glide([[1.22,.24,1.12,1.81,0,1.09,.64,46],[1.87,.014,1.22,1.59,0,1.164,.68,42],[2.56,-.106,1.33,1.85,.015,1.16,.64,47]]),
 glide([[2.15,.93,1.51,2.14,.45,1.365,.0,46],[3.3,.655,1.51,1.68,.454,1.436,0,45],[4.07,.4,1.435,1.6,.44,1.45,0,45]]),
 glide([[3.61,-.20,1.78,3.76,0,1.29,.04,49],[4.53,.013,1.68,3.63,0,1.28,.03,49],[5.55,.1,1.52,3.38,0,1.285,.1,49],[6.52,.18,1.42,3.25,.01,1.26,.2,51]])];
 if(paths.length!==plan.shots.length)throw Error('Provide one camera path per shot');
 const index=t=>Math.max(0,plan.shots.findLastIndex(s=>t>=s.at));
 const camAt=t=>paths[index(t)](t);
 const move=glide([[0,-.1,-.01,0],[.32,.04,.06,.03],[.78,-.21,-.11,-.082],[1.24,-.28,-.21,.06],[1.61,-.32,-.2,.04],[1.8,-.22,.08,-.11],[2.22,-.39,-.12,.06],[2.85,-.51,.01,.11],[3.76,-.45,-.08,-.04],[4.35,-.05,.035,.10],[4.72,-.14,-.05,0],[5.1,-.22,.1,-.05],[5.58,-.29,-.18,.06],[6.44,-.33,-.12,-.08]]);
 const watch=glide([[0,.31,-.06,.04],[1.43,.21,-.16,-.03],[1.78,.07,.055,.14],[2.4,.05,-.22,-.055],[2.85,.32,-.02,.13],[3.25,.36,-.085,-.03],[3.86,.235,.013,-.10],[4.97,.31,.04,-.02],[5.6,.1,-.19,.126],[6.33,.34,.04,.02]]);
 const head=([yaw,pitch,tilt])=>({yaw,pitch,tilt});
 return {dur:6.35,camAt,actors:[o,m],subjects(t){
  this.update(t,t);
  const i=index(t);
  return [o,m].map((p,j)=>{const st=stand(p.G,p.J.pos,j?1.79:1.34,t);
    return {name:p.def.name,head:p.J.Hc,r:p.G.R,face:p.J.Fh,feet:p.J.pos,key:i===3||i===2*j,close:plan.shots[i].close,
      plant:{L:st.feet.L.p,R:st.feet.R.p}}})
 }, cuts:plan.shots.slice(1).map(s=>({t:s.at,why:s.reason})),update(ts,t){
  const path=paths[index(t)],p=path(ts);
  ctx.setCam(p.slice(0,3),p.slice(3,6),p[6]);ctx.setFocus(Math.hypot(...p.slice(0,3).map((x,i)=>x-p[i+3])),{range:index(t)===1?.11:.47,max:8,farK:.68});
  tick(ts,[o,m]);
  const point=sst(.19,.81,ts)-sst(1.66,2.04,ts), shrug=sst(3.91,4.38,ts)-sst(5.05,5.49,ts);
  const s=stand(o.G,[-0.455,0,-.13],1.34,ts);
  o.draw({...s,...otto(t),head:head(move(ts)),lean:.07*point-.085*bump(ts,1.66,2.1),hands:{
    L:{a:[.36+point*.39,.26+.11*point+.32*shrug,-.62+.65*point+.8*shrug]},
    R:{a:[.39,.16+.5*shrug,-.46+.74*shrug]}}},{t});
  const q=sst(2.42,2.9,ts)-sst(3.65,4.1,ts);
  m.draw({...stand(m.G,[.466,0,-.17],1.79,ts,{seed:5}),...mae(t),head:head(watch(ts)),lean:.025+.105*q-.14*bump(ts,1.61,2.27),
    hands:{R:{a:[.48,.18+.22*q,-.49+.76*q]},L:{a:[.38,.24,-.49]}}},{t})
 }}
}

