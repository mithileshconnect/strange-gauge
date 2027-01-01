import * as T from 'three';
import {rail,passage,pier,overlap} from './kit/travel.js';
import {actor} from './cast/rick.js';
import {stand,sst,bump} from './cast/figure.js';
import {reactions} from './cast/react.js';
import {rooftop} from './sets/rooftop.js';
import {workshop} from './sets/clockshop.js';
import {practical,contact,timber,batchStill} from './kit/practicals.js';
function works(ctx,root){
 const metal=(color,m=.2,r=.45)=>new T.MeshStandardMaterial({color,metalness:m,roughness:r});
 const brass=metal('#dfa34a',.38),dark=metal('#472731'),teal=metal('#16516a'),steel=metal('#6e9eae'),copper=metal('#bf5931'),wood=timber({base:'#945238'});
 const part=(p,g,m,x,y,z)=>{const o=new T.Mesh(g,m);p.add(o);o.position.set(x,y,z);o.receiveShadow=true;return o};
 const box=(p,m,x,y,z,w,h,d)=>part(p,new T.BoxGeometry(w,h,d),m,x,y,z);
 const disk=(p,m,x,y,z,r,d)=>{const c=part(p,new T.CylinderGeometry(r,r,d,48),m,x,y,z);c.rotation.x=Math.PI/2;return c};
 const hoop=(p,m,x,y,z,r,w)=>part(p,new T.TorusGeometry(r,w,8,64),m,x,y,z);
 box(root,teal,0,1,-1.5,9,8,.22);
 for(let i=-11;i<=11;i++){box(root,wood,0,-.04,i*.37,7,.08,.368);box(root,dark,i*.32,1,-1.36,.018,6,.054)}
 for(let i=-4;i<=4;i++){let x=i*.83;box(root,copper,x,1.3,-1.16,.12,4,.13);for(let y of [.38,1.76,2.72]){box(root,brass,x,y,-1.16,.159,.12,.17);disk(root,dark,x,y,-1.05,.029,.04)}}
 const wheels=[];
 function gear(x,y,r,count,m,rate){
  let g=new T.Group();g.position.set(x,y,-.78);root.add(g);g.userData.moves=true;wheels.push([g,rate]);
  hoop(g,m,0,0,0,r*.90,r*.09);hoop(g,brass,0,0,.05,r*.88,.009);
  for(let i=0;i<count;i++){const a=2*Math.PI*i/count;box(g,m,r*Math.cos(a),r*Math.sin(a),0,r*.16,2.89*r/count,.083).rotation.z=a}
  for(let i=0;i<4;i++)box(g,m,0,0,0,r*1.8,r*.106,.062).rotation.z=i*Math.PI/4;
  disk(g,dark,0,0,0,r*.28,.14);disk(g,brass,0,0,.09,r*.19,.1);disk(g,steel,0,0,.16,r*.09,.09)
 }
 gear(-.74,1.5,.59,28,brass,.22);gear(.14,2.12,.47,22,copper,-.28);gear(.85,1.39,.53,25,brass,.25);gear(-.98,.46,.43,20,copper,-.305);
 box(root,teal,0,.362,.52,2.96,.73,.38);
 box(root,wood,0,.754,.52,3,.098,.45);box(root,brass,0,.684,.722,2.98,.024,.033);
 for(let i=-3;i<=3;i++){box(root,dark,.4*i,.36,.73,.345,.53,.04);box(root,teal,.4*i,.36,.76,.31,.48,.04);disk(root,brass,.4*i,.51,.81,.033,.05)}
 const bulb=new T.MeshStandardMaterial({color:'#fff0b7',emissive:'#ffb74e'});
 const lamps=[];
 for(const x of [-.58,.58]){
  box(root,dark,x,2.75,.09,.022,1.7,.022);part(root,new T.CylinderGeometry(.071,.18,.15,32),teal,x,1.99,.09);
  hoop(root,brass,x,1.915,.09,.18,.012).rotation.x=1.57;
  part(root,new T.SphereGeometry(.076,18,14),bulb,x,1.929,.09);
  lamps.push(practical(ctx,root,{at:[x,1.903,.09],target:[x*.5,.8,.46],bulb,power:2.93,haze:.153,particles:15,length:1.12,reach:2.28,angle:.52}))
 }
 const glow=new T.PointLight('#68ceff',4.9,4);glow.position.set(.1,2.68,.45);root.add(glow);
 for(let i=0;i<6;i++){let x=(i%2?1:-1)*(.265+i*.082);disk(root,brass,x,.832,.55,.045,.038);contact(root,[x,.806,.55],.13,.092)}
 batchStill(root);return t=>{for(const [g,w] of wheels)g.rotation.z=t*w;for(const l of lamps)l.update(t)}
}
export async function build(ctx){
 const plan=await (await fetch(new URL('./direction.json',import.meta.url))).json();
 const roof=await rooftop(ctx),shop=await workshop(ctx),mid=ctx.scene.getObjectByName('Morrow Clock Repair'),end=new T.Group();ctx.scene.add(end);
 const tick=works(ctx,end),roots=[roof.room,mid,end];
 for(let i=0;i<1;i++)for(let j=0;j<2;j++)pier(roots[i+j],{x:j?-1.25:1.25,z:2.83,width:.386});
 const camAt=rail([
 [-.65,-.62,1.43,1.95,-.5,1.34,0,43],[.45,-.38,1.39,2.08,-.4,1.28,0,44],
 [1.84,.04,1.16,3.94,.02,1.13,0,46],[2.73,.15,1.23,3.56,.13,1.19,0,45],
 [3.22,.4,1.26,3.44,.4,1.22,0,45],[3.98,2.1,1.26,3.44,2.1,1.22,0,45],
 [4.6,2.18,1.29,2.99,2.14,1.24,0,44],[5.92,2.47,1.28,2.45,2.38,1.23,.25,43],
 [6.68,2.5,1.03,1.38,2.5,1.008,.74,43],[7.17,2.5,1.01,1.18,2.50,1.005,.74,43]
 ],{ease:.45});
 const close=rail([[6.35,-.83,1.53,1.13,-.8,1.5,-.74,43],[6.9,-.74,1.5,1.54,-.74,1.5,-.74,43],
 [7.34,-.59,1.42,2.31,-.61,1.42,-.4,44],[8.24,-.09,1.23,3.12,-.02,1.19,.05,45],
 [9.67,.06,1.31,2.13,.00,1.27,.04,43],[10.63,.08,1.35,1.91,0,1.29,.02,43]],{ease:.42});
 const joins=[3.60],move=passage(ctx,camAt,roots.slice(0,2).map((root,i)=>({root,origin:[i*2.5,0,0],state:i?'clockroom':'terrace'})),joins);
 const cast=[];for(const spec of Object.values(plan.cast))cast.push(await actor(ctx,spec,{cw:2.17,ch:2.81,maxPx:2060,receive:false,cast:false}));
 const plays=[reactions([[1.26,'afraid',1],[2.1,'annoyed',1]],{initial:'doze'}),reactions([[1.54,'panic',-1],[2.29,'suspicious',-1]],{initial:'doze',seed:7}),reactions([[3.82,'proud',1],[4.89,'bluff',1],[5.82,'listen',1]],{initial:'smug'}),reactions([[7.32,'asleep',1],[8.59,'asleep',-1]],{initial:'doze'})];
 for(let [i,x] of [[0,-.39],[1,.42]])contact(roof.room,[x,.009,.16],.57,.41,.7);
 function draw(ts,tc,late){
 end.visible=late;
 if(late){mid.visible=roof.room.visible=false;ctx.setState('clockroom')}
 
 const {i,local:c}=late?{i:2,local:close(ts)}:move(ts);
 if(late)ctx.setCam(c.slice(0,3),c.slice(3,6),c[6]);
 ctx.setFocus(c[2]-(i===1?.28+.46*sst(5.96,6.52,ts):late?-.74+.83*sst(7,8,ts):.09),{range:.42,max:4.5,farK:.73});
 if(i===0)roof.tick(ts,.68);if(i===1)shop(.3+ts*.14,[cast[2]]);if(i===2)tick(ts);
 for(const [k,p] of cast.entries()){
  if([0,0,1,2][k]!==i){p.mesh.visible=false;p.prox.visible=false;continue}
  const a=plays[k](ts,tc),x=[-.39,.42,-.397,0][k],pose=stand(p.G,[x,0,k<2?.15:-.049],[1.3,1.9,1.32,1.55][k],ts,{seed:2+k});
  const u=ts-k*.275,jolt=bump(u,1.2,1.82),raise=sst(1.26,1.52,u)-sst(2.04,2.62,u),n=bump(ts,4.21,5.93),breath=Math.sin(ts*5.2);
  const hands=k<2?{L:{a:[.32,.35+.28*raise,-.77+1.38*raise]},R:{a:[.34,.22+.33*raise,-.79+1.32*raise]}}:k===2?{L:{a:[.58,.42,-.5+.81*n]},R:{a:[.26,.32+.47*n,-.65+1.28*n]}}:{L:{a:[.7,.25,-.42]},R:{a:[.7,.19,-.42]}};
  if(k===3){p.mesh.material.uniforms.tint.value.setRGB(.884,.819,.731);a.head.tilt=.31+breath*.067;a.head.pitch=-.23+breath*.085;a.lean=.29+.047*breath;a.E.mopen=.1+.75*bump(ts,8.74,9.88)}
  if(k<2){p.mesh.material.uniforms.tint.value.setRGB(.93,.886,.935);a.head.pitch+=-.19*(1-sst(1.23,1.42,u));a.lean+=.09-.16*jolt}
  p.draw({...pose,...a,hands},{t:tc});
 }
 }
 const early=(t,k)=>draw(t,k,false),late=(t,k)=>draw(t,k,true);
 return {actors:cast,dur:10.1,camAt:t=>t<6.88?camAt(t):close(t),joins,cuts:[{t:6.88,why:'Match the dial to its drive wheel during the moving overlap'}],
 subjects(t){
    draw(t,t,t>=6.88);
    return cast.flatMap((p,k)=>p.mesh.visible?[{name:p.def.name,head:p.J.Hc.clone().add(new T.Vector3(k===2?2.5:0,0,0)),r:p.G.R,feet:p.J.pos.clone().add(new T.Vector3(k===2?2.5:0,0,0)),face:p.J.Fh,
      key:[t<2.84,t>1.48&&t<3.16,t>4.06&&t<5.94,t>7.87][k],close:['Open on a sleeping face and catch the recoil','Reveal the second witness waking up','Follow the boast to the clock','Read the source of the snore'][k]}]:[])
  },
  layers:overlap([{at:0,run:early},{at:6.76,fade:.24,run:late}]),update(t,k){draw(t,k,k>=6.88)}};
}


