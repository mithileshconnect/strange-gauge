import * as T from 'three';

// A cloud bank with soft, scalloped edges and a bright rim, lit from the left.
export function dawn(ctx,{sun=[-.194,.628,-1]}={}){
 if(!Array.isArray(sun)||sun.length!==3||!sun.every(Number.isFinite)||Math.hypot(...sun)<1e-6)throw Error('dawn needs a nonzero world direction [x, y, z]');
 const time={value:0};
 const sky=new T.Mesh(new T.SphereGeometry(650,40,22),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{seconds:time,sunDir:{value:new T.Vector3(...sun).normalize()}},
 vertexShader:`varying vec3 ray;void main(){ray=position;vec4 clip=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);gl_Position=clip.xyww;}`,
 fragmentShader:`varying vec3 ray;uniform float seconds;uniform vec3 sunDir;
 float h(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
 float f(vec2 p){return .52*n(p)+.26*n(p*2.01)+.14*n(p*4.12)+.08*n(p*8.3);}
 void main(){vec3 v=normalize(ray);float d=length(v-normalize(sunDir));
 vec3 color=mix(vec3(1.23,.74,.48),vec3(.035,.242,.64),smoothstep(.01,.5,v.y));
 vec2 p=vec2(atan(v.x,-v.z),v.y*1.46)*5.4+vec2(.013*seconds,10.9);
 float a=f(p)+.22*f(3.*p)-.14*v.y;
 float light=f(p+vec2(.03,-.14));
 color=mix(color,mix(vec3(1.8,1.29,.8),vec3(.56,.55,.69),smoothstep(.32,.72,light)),smoothstep(.54,.615,a)*.92);
 color+=vec3(1.,.63,.27)*(.028/(d+.055)+1.65*exp(-d*18.)+18.*(1.-smoothstep(.032,.035,d)));
 gl_FragColor=vec4(color,1.);}`}));
 sky.frustumCulled=false;sky.renderOrder=-990;ctx.scene.add(sky);
 return {set(){},update(t){time.value=t}};
}
