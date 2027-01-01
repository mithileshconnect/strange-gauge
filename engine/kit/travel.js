// Gurwo | a shared camera in metres, scene changes hidden by actual foreground geometry.
import * as T from 'three';
// Integrate smoothly blended segment velocities. Exact lines between corners, C2 joins,
// no overshoot, no dependency on frame history. A row [t,...values] is a guide point.
// End rows are held. Add lead/trail keys beyond a shot to pass a cut at speed.
export function coast(rows,radius=.34){
 if(!(radius>0)||!Number.isFinite(radius)||rows.length<2||rows.some((r,i)=>r.length!==rows[0].length||r.length<2||!r.every(Number.isFinite)||(i&&r[0]<=rows[i-1][0])))throw Error('coast: use increasing time keys and positive easing radius');
 const keys=rows.map(([t,...v])=>({t,v}));
 const segs=keys.slice(1).map(({t,v},i)=>v.map((x,j)=>(x-keys[i].v[j])/(t-keys[i].t)));
 const knots=keys.map(({t,v},i)=>{
  const a=segs[i-1]||v.map(()=>0),b=segs[i]||v.map(()=>0);
  const w=Math.min(radius,.49*(t-(keys[i-1]?.t??-Infinity)),.49*((keys[i+1]?.t??Infinity)-t));
  return {t,v,w,a,b}
 });
 return t=>{
  let k=knots.find(q=>t<q.t+q.w);
  if(!k)return keys.at(-1).v.slice();
  const {a,b,v,w}=k,dt=t-k.t,u=Math.max(0,Math.min(1,(dt+w)/(2*w))),h=2*w*u*u*u*(1-u*.5);
  return v.map((x,i)=>x+a[i]*dt+(b[i]-a[i])*h)
 }
}
export function rail(rows,{ease=.34}={}){
 if(rows.some(r=>r.length!==8||r[7]<10||r[7]>110))throw Error('rail: [seconds,x,y,z,targetX,targetY,targetZ,verticalFOV]');
 const sample=coast(rows,ease);
 const at=t=>{
  const c=sample(t);
  if(Math.hypot(c[0]-c[3],c[1]-c[4],c[2]-c[5])<.06)throw Error('Camera crossed its target at '+t);
  return c;
 };
 return at
}
// Per-room coordinates are rebased while the lens is completely covered. Always report
// the original world rail to camAt so adaptive motion blur never sees a false teleport.
export function passage(ctx,camAt,rooms,joins){
 if(rooms.length!==joins.length+1||joins.some((t,i)=>!Number.isFinite(t)||(i&&t<=joins[i-1])))throw Error('passage: one increasing join per room change');
 return ts=>{
  const i=joins.reduce((v,t)=>v+Number(ts>=t),0),room=rooms[i],C=camAt(ts);
  rooms.forEach(({root},j)=>root.visible=j===i);
  if(room.state)ctx.setState(room.state);
  const local=C.map((x,j)=>j<6?x-(room.origin||[0,0,0])[j%3]:x);
  ctx.setCam(local.slice(0,3),local.slice(3,6),local[6]);
  return {i,local,C}
 }
}
// A fluted pier attached to the world, not the screen. Use only on a lateral, level
// crossing. Choose depth to clear near clipping and cover both sides of the change.
export function pier(root,{x,y=1.3,z,width=.7,height=5,base='#251e29',band='#ac794c'}){
 const g=new T.Group();root.add(g);g.position.set(x,y,z);
 const block=(dx,w,d,c)=>{
  const m=new T.Mesh(new T.BoxGeometry(w,height,d),new T.MeshBasicMaterial({color:c}));
  m.position.x=dx;g.add(m)
 };
 block(0,width,.08,base);
 for(const s of [-1,1]){
  block(s*width*.453,width*.085,.106,'#493035');
  block(s*width*.405,width*.012,.112,band);
  block(s*width*.36,width*.006,.116,band);
  for(let j=1;j<=5;j++)block(s*width*j*.056,width*.024,.095,'#302330')
 }
 return g
}
// Short moving overlap for two related compositions. Call from api.layers.
// For a shared physical room use passage instead. Keep post and visibility local to run.
export function overlap(shots){
 if(!shots.length||shots.some((s,i)=>typeof s.run!=='function'||!Number.isFinite(s.at)||(i&&s.at<=shots[i-1].at)||(s.fade??0)<0||s.at+(s.fade??0)>(shots[i+1]?.at??Infinity)))throw Error('Check shot order, callbacks and overlap lengths');
 return t=>{
  const i=Math.max(0,shots.findLastIndex(s=>t>=s.at)),{run,at,fade=0}=shots[i],u=fade?(t-at)/fade:1;
  return i&&u>=0&&u<1?[{run:shots[i-1].run,alpha:1-u*u*(3-2*u)},{run,alpha:1}]:[{run,alpha:1}]
 }
}

// Add a continuous orbit to a sampled rail. Rows are
// [seconds, horizontal radians, radius multiplier, vertical lift, aim lift].
// The pivot is [x,z] or a function of absolute time returning [x,z].
export function arcAround(base,pivot,rows,{ease=.32}={}){
 if(typeof base!=='function'||!Array.isArray(rows)||rows.some(r=>r.length!==5||r[2]<=0))
   throw Error('arcAround needs a camera function and [time,angle,positive scale,lift,aim lift] rows');
 const profile=coast(rows,ease);
 return t=>{
  const cam=base(t),p=typeof pivot==='function'?pivot(t):pivot;
  if(!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)||cam?.length!==7||!cam.every(Number.isFinite))
    throw Error('Invalid camera or pivot for arcAround at '+t);
  const [a,k,h,y]=profile(t),[cx,cz]=p,dx=cam[0]-cx,dz=cam[2]-cz;
  const c=Math.cos(a),s=Math.sin(a),x=cx+k*(dx*c-dz*s),z=cz+k*(dx*s+dz*c);
  if(Math.hypot(x-cam[3],cam[1]+h-cam[4]-y,z-cam[5])<.06)throw Error('Arc crossed the target at '+t);
  return [x,cam[1]+h,z,cam[3],cam[4]+y,cam[5],cam[6]];
 };
}
