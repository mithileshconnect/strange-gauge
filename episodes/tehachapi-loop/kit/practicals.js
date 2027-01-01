// Lightweight set dressing for Gurwo. All painting is seeded, local and done once.
import * as T from 'three';
import {additive} from './light.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const TAU=2*Math.PI;
export const seeded=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
export function canvasMap(w,h,paint,srgb=true){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;
 paint(cv.getContext('2d'),w,h);
 const map=new T.CanvasTexture(cv);if(srgb)map.colorSpace=T.SRGBColorSpace;
 map.anisotropy=4;return map
}
function repeat(tex,xy){tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(...xy);return tex}
// A few long brush marks and worn edges give broad materials a scale. Shared UVs align the broken gloss.
export function timber({base='#995332',seed=42,rough=.58,grain=1,repeat:xy=[1,1],metal=0}={}){
 const paint=gloss=>(c,w,h)=>{
  const rand=seeded(seed);
  c.fillStyle=gloss?'#eeeeee':base;c.fillRect(0,0,w,h);
  for(let j=0;j<190;j++){
   let y=rand()*h,len=60+rand()*870,x=rand()*(w+400)-400,bright=rand()>.53;
   c.globalAlpha=(.026+rand()*.116)*grain;
   c.lineWidth=j<27?3+rand()*13:rand()*2+.4;
   c.strokeStyle=gloss?(bright?'#343434':'#fff'):(bright?'#ffdf99':'#200f19');
   c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+len*.35,y+rand()*6,x+len*.66,y-5,x+len,y+rand()*2);c.stroke();
  }
  for(let j=0;j<3;j++){
   c.save();c.translate(rand()*w,rand()*h);c.globalAlpha=.12*grain;
   for(let k=1;k<=6;k++){c.lineWidth=1.3;c.beginPath();c.ellipse(0,0,6+k*k*2.8,1+k*1.3,0,0,TAU);c.stroke()}
   c.restore()
  }
  c.globalAlpha=1;
  const g=c.createLinearGradient(0,0,0,h);
  for(const [at,v] of [[0,'#180b1b70'],[.012,'#ffde8942'],[.038,'#ffd09500'],[.94,'#210b1400'],[1,'#180b1b68']])g.addColorStop(at,v);
  if(!gloss){c.fillStyle=g;c.fillRect(0,0,w,h)}
 };
 return new T.MeshStandardMaterial({name:'brushed timber',map:repeat(canvasMap(1024,256,paint(false)),xy),
  roughnessMap:repeat(canvasMap(1024,256,paint(true),false),xy),roughness:rough,metalness:metal})
}
export function wallPrint({base='#194556',line='#568083',accent='#c59e62',repeat:xy=[12,6]}={}){
 const map=canvasMap(512,512,(c,w,h)=>{
  c.fillStyle=base;c.fillRect(0,0,w,h);
  c.lineWidth=2;c.strokeStyle=line;c.globalAlpha=.36;
  for(let j=0;j<=2;j++)for(let i=-1;i<=2;i++){
   c.save();c.translate(i*512+256*(j%2),j*256);
   c.beginPath();c.moveTo(-256,0);c.bezierCurveTo(-124,-18,-64,-146,0,-256);c.bezierCurveTo(64,-146,124,-18,256,0);c.stroke();
   for(let k=0;k<4;k++){
    c.rotate(Math.PI/2);c.fillStyle=line;c.beginPath();c.moveTo(0,-24);c.quadraticCurveTo(-46,-63,0,-132);c.quadraticCurveTo(46,-63,0,-24);c.fill();
    c.fillStyle=accent;c.beginPath();c.ellipse(0,-48,5,19,0,0,TAU);c.fill()
   }
   c.beginPath();c.arc(0,0,11,0,TAU);c.fill();c.restore()
  }
  c.globalAlpha=.11;c.lineWidth=1;for(let j=0;j<32;j++){c.beginPath();c.moveTo(j*16,0);c.lineTo(j*16,h);c.stroke()}
 });
 return new T.MeshStandardMaterial({name:'printed wall',map:repeat(map,xy),roughness:.88})
}
let glowMap,shadeMap;
const falloff=(p)=>canvasMap(128,128,c=>{
 const g=c.createRadialGradient(64,64,0,64,64,64);for(const [x,a] of p)g.addColorStop(x,'rgba(255,255,255,'+a+')');c.fillStyle=g;c.fillRect(0,0,128,128)
},false);
export function halo(parent,at,color,diameter,intensity=.35){
 glowMap??=falloff([[0,1],[.12,.78],[.27,.4],[.52,.125],[.79,.028],[1,0]]);
 const m=additive(new T.SpriteMaterial({color,map:glowMap,opacity:intensity,depthTest:true}));
 const s=new T.Sprite(m);s.position.set(...at);s.scale.set(diameter,diameter,1);s.renderOrder=7;parent.add(s);return s
}
export function contact(parent,at,width,depth,opacity=.5,angle=0){
 shadeMap??=falloff([[0,1],[.3,.88],[.66,.39],[1,0]]);
 const m=new T.MeshBasicMaterial({map:shadeMap,color:0x210e22,transparent:true,depthWrite:false,opacity});
 const mesh=new T.Mesh(new T.PlaneGeometry(width,depth),m);
 mesh.rotation.order='YXZ';mesh.rotation.x=-Math.PI/2;mesh.rotation.y=angle;mesh.position.set(...at);parent.add(mesh);return mesh
}
// Sample a dimmer by film time. Equal levels hold, short ramps read as a switch.
// Pure sampling keeps seeks, slow motion and temporal supersampling repeatable.
export function lightCue(points){
 if(!Array.isArray(points)||!points.length||points.some((k,i)=>!Array.isArray(k)||k.length!==2||
   !k.every(Number.isFinite)||k[1]<0||(i>0&&k[0]<=points[i-1][0])))throw Error('Use increasing [seconds, nonnegative brightness] pairs');
 const keys=points.map(k=>k.slice());
 return t=>{
  const i=keys.findIndex(([time])=>time>t);
  if(i===0)return keys[0][1];
  if(i===-1)return keys.at(-1)[1];
  const [start,a]=keys[i-1],[end,b]=keys[i],u=(t-start)/(end-start);
  return a+(b-a)*u*u*(3-2*u)
 }
}
// Soft conical volume. A single analytic screen-facing slice follows the axis of the light.
// The shade, light, volume and dust use the same units. No moving noise or volumetric marching.
export function practical(ctx,parent,{at,target,color='#ffba66',power=3,angle=.6,penumbra=.8,reach=3,source=.093,
  glow=.58,haze=.09,length=1,particles=0,seed=37,bulb,emission=5}){
 const origin=new T.Vector3(...at),down=new T.Vector3(...target).sub(origin).normalize();
 const light=new T.SpotLight(color,power,reach,angle,penumbra,2);light.position.copy(origin);light.target.position.set(...target);
 parent.add(light,light.target);
 const s=halo(parent,at,color,source*8,glow);
 const geo=new T.PlaneGeometry(1,1), uni={radiance:{value:new T.Color(color)},gain:{value:haze},ratio:{value:source/(source+length*Math.tan(angle))}};
 const mat=additive(new T.ShaderMaterial({side:T.DoubleSide,uniforms:uni,
  vertexShader:'varying vec2 tuv;void main(){tuv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 tuv;uniform float gain,ratio;uniform vec3 radiance;void main(){float v=tuv.y;float u=abs(tuv.x-.5)*2./mix(ratio,1.,v);float x=1.-smoothstep(.02,1.,u);float a=gain*x*(1.-smoothstep(.0,1.,v))*smoothstep(0.,.05,v);gl_FragColor=vec4(radiance,a);}'
 }));mat.forceSinglePass=true;
 const beam=new T.Mesh(geo,mat);beam.position.copy(origin).addScaledVector(down,length/2);beam.scale.set(2*(source+length*Math.tan(angle)),length,1);
 beam.renderOrder=3;parent.add(beam);
 const toward=new T.Vector3(),side=new T.Vector3(),normal=new T.Vector3(),basis=new T.Matrix4();
 const rnd=seeded(seed),stars=Float32Array.from({length:particles*3},rnd),dust=new T.BufferGeometry();
 const attr=new T.BufferAttribute(new Float32Array(particles*3),3);
 dust.setAttribute('position',attr);const motes=new T.Points(dust,additive(new T.PointsMaterial({map:glowMap,color:'#ffe5a8',size:.019,opacity:.86})));
 motes.frustumCulled=false;motes.renderOrder=5;if(particles)parent.add(motes);
 const dx=new T.Vector3().crossVectors(down,Math.abs(down.x)>.84?new T.Vector3(0,0,1):new T.Vector3(1,0,0)).normalize();
 const dz=new T.Vector3().crossVectors(down,dx),p=new T.Vector3();
 const scale=Number(ctx.Q.get('practicals')??1),override=Number.isFinite(scale)?Math.max(0,scale):1;
 const update=(t,level=1)=>{
   const k=Math.max(0,level*override);light.intensity=k*power;s.material.opacity=k*glow;uni.gain.value=k*haze;
   if(bulb)bulb.emissiveIntensity=emission*k;
   motes.material.opacity=.86*k;
   toward.copy(ctx.camera.position);parent.worldToLocal(toward);toward.sub(origin).normalize();
   side.crossVectors(down,toward);const alignment=side.length();
   beam.visible=haze>0&&k>0&&alignment>.12;s.visible=glow*k>0;
   if(beam.visible){side.normalize();normal.crossVectors(side,down);basis.makeBasis(side,down,normal);beam.quaternion.setFromRotationMatrix(basis);uni.gain.value*=Math.min(1,(alignment-.12)*1.75)}
   for(let i=0;i<particles;i++){
    const j=i*3,v=.06+.8*stars[j]+.041*Math.sin(t*.74+j),a=TAU*stars[j+1]+.19*t;
    const r=(source+length*v*Math.tan(angle)*.83)*Math.sqrt(stars[j+2]);
    p.copy(origin).addScaledVector(down,v*length).addScaledVector(dx,r*Math.cos(a)).addScaledVector(dz,r*Math.sin(a));
    attr.setXYZ(i,p.x,p.y,p.z)
   }
   attr.needsUpdate=true;
 };
 update(0);
 return {light,beam,motes,glow:s,update}
}
// Combine only static opaque scenery. Mark animated subtrees with userData.moves = true.
export function batchStill(root){
 root.updateWorldMatrix(true,true);const inv=root.matrixWorld.clone().invert(),sets=new Map(),mx=new T.Matrix4();
 function visit(o){
  if(o.userData.moves||!o.visible)return;
  if(o.isMesh&&!o.isSkinnedMesh&&!o.isInstancedMesh&&!Array.isArray(o.material)&&!o.material.transparent&&
    !o.material.vertexColors&&!o.morphTargetInfluences&&!o.geometry.attributes.tangent&&
    o.geometry.drawRange.count===Infinity&&o.geometry.attributes.uv&&o.geometry.attributes.normal){
   const id=o.material.uuid+Number(o.castShadow)+Number(o.receiveShadow);
   if(!sets.has(id))sets.set(id,[]);sets.get(id).push(o)
  }
  for(const ch of o.children)visit(ch)
 }
 visit(root);let saved=0;
 for(const list of sets.values()){
  if(list.length<2||list.some(m=>m.children.length))continue;
  const pieces=list.map(m=>{
   const g=m.geometry.clone();for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);
   if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));
   return g.applyMatrix4(mx.multiplyMatrices(inv,m.matrixWorld))
  });
  const merged=mergeGeometries(pieces);
  if(!merged){for(const g of pieces)g.dispose();continue}
  const a=list[0],m=new T.Mesh(merged,a.material);
  m.name=a.material.name||'scenery';m.castShadow=a.castShadow;m.receiveShadow=a.receiveShadow;
  for(const o of list)o.removeFromParent();for(const g of pieces)g.dispose();root.add(m);saved+=list.length-1
 }
 return saved
}
