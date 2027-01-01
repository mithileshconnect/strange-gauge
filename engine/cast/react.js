// Perform a thought as a sequence. Set side toward the on-screen cause, not the camera.
// These are acting choices for fiction. None of the gestures diagnose real behaviour.
import {perform} from './performance.js';
import {sst} from './figure.js';
export const beats={
 proud:['think','earned','smug',-.082,.085,-.08,.78],
 afraid:['surprise','scared','worry',-.14,-.05,.09,.65],
 bluff:['tell','cover','sheepish',.043,-.055,.055,.85],
 caught:['freeze','gulp','sheepish',-.082,-.1,-.09,.62],
 suspicious:['think','doubt','dry',.083,.018,.12,.92],
 disbelief:['surprise','doubt','deadpan',-.09,.03,.105,.8],
 delight:['surprise','delighted','grin',.091,.065,.067,.67],
 annoyed:['dry','angry','deadpan',.068,-.075,-.07,.74],
 relieved:['gulp','exhale','smile',.06,-.08,.05,.85],
 asleep:['doze','snore','doze',.1,-.17,.15,1.17],
 listen:['calm','alert','think',.064,.01,-.15,.66],
 panic:['worry','shock','scared',-.17,.105,.12,.57]
};
// Cues [time of cause, beat, side +/-1, intensity 0..1.3]. Gaze leads neck and spine.
// The caller adds offsets to existing keyed controls before IK. Voice keeps lip priority.
export function reactions(cues,{initial='calm',seed=1,voice=[],blinks=[]}={}){
 const faces=[[0,initial]],moves=[];
 for(let j=0;j<cues.length;j++){
  const [t,key,side=1,gain=1]=cues[j],b=beats[key],gap=(cues[j+1]?.[0]??Infinity)-t;
  if(!Object.hasOwn(beats,key)||!Number.isFinite(t)||t<0||gap<.25||Math.abs(side)!==1||!Number.isFinite(gain)||gain<0||gain>1.3)throw Error('Invalid reaction '+key+' at '+t);
  const [a,hit,end,lean,pitch,tilt,span]=b,d=Math.min(span,gap*.92);
  faces.push([t+d*.046,a,.12*d],[t+d*.24,hit,.24*d],[t+d*.77,end,.22*d]);
  moves.push({t,key,side,gain,lean,pitch,tilt,d})
 }
 const face=perform(faces,{seed,voice,blinks});
 const play=(t,tc=t)=>{
  const state=face(tc),head={pitch:0,tilt:0,yaw:0};let lean=0,twist=0;
  for(const m of moves){
   const u=(t-m.t)/m.d,v=(tc-m.t)/m.d;
   if(Math.min(u,v)>1.36||Math.max(u,v)<0)continue;
   const pulse=(x,a,b,c,d)=>sst(a,b,x)*(1-sst(c,d,x));
   const follow=pulse(u,.15,.44,.56,1.11)*m.gain,body=pulse(u,.24,.52,.64,1.23)*m.gain;
   const peek=m.key==='bluff'?-1:1;
   state.E.lookX=state.E.lookX*(1-pulse(v,0,.1,.47,.83))+m.side*peek*.9*pulse(v,0,.1,.47,.83);
   head.yaw-=m.side*.18*follow;head.pitch+=m.pitch*follow;head.tilt+=m.tilt*m.side*follow;
   lean+=m.lean*body;twist-=m.side*.092*body
  }
  return {...state,head,lean,twist}
 };
 play.faces=faces;return play
}
