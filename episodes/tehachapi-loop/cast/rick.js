// Rick V1.1 vector wardrobe and ink on the Gurwo skeleton. Private local adaptation.
import {make,expr,sst} from './figure.js';
import {buildChar} from './rick/castkit.mjs';
import {drawCharacter,turned,turnedHead,INK,brush} from './rick/char2d.mjs';
import {wear,HATS2,PIECES2} from './rick/head_wear.mjs';
import {HAIR_STYLES,HATS,PIECES} from './rick/hair_lib.mjs';
import {MEMES,memeDefs} from './rick/memes.mjs';
import {OUTFITS} from './rick/outfit_lib.mjs';
export const library={hair:Object.keys(HAIR_STYLES),hat:Object.keys({...HATS,...HATS2}),piece:Object.keys({...PIECES,...PIECES2}),outfit:Object.keys(OUTFITS),accent:Object.keys(MEMES)};
const clamp=x=>Math.max(0,Math.min(1,x));
// The drawing turns with the pose: a fine bake from the front over the side to the back for both directions, the two nearest drawings blended.
// A pure function of the pose, so any frame or subframe can be drawn alone. About 280 vector drawings, 0.6 s and 240 MB per character.
const BODY=[0,32,48],HEAD=[0,6,70,94];   // index of the drawing at each whole turn position (char2d turned, turnedHead)
const steps=K=>Array.from({length:K.at(-1)+1},(_,i)=>{const j=Math.min(K.length-2,K.findLastIndex(k=>k<=i));return j+(i-K[j])/(K[j+1]-K[j])});
function between(c,list,K,pos,...box){
 const j=Math.max(0,Math.min(K.length-2,Math.floor(pos))),x=Math.max(0,Math.min(list.length-1,K[j]+(pos-j)*(K[j+1]-K[j]))),i=Math.min(list.length-2,Math.floor(x)),w=x-i,a=c.globalAlpha;
 if(w<.996)c.drawImage(...list[i],...box);
 if(w>.004){c.globalAlpha=w<.996?a*w:a;c.drawImage(...list[i+1],...box);c.globalAlpha=a}
}
// x, z = the way he faces, to screen-right and to the lens. far = how far past the side; near x = 0 (a head tipped up, down or over) left and right are the same drawing, so a change of sign never shows.
const past=z=>1-sst(-.75,-.1,z),sure=x=>sst(0,.35,Math.abs(x));
const over=(x,z)=>past(z)*(1-sst(.97,1,sure(x)));   // the back drawing on its own, when he tips over without passing a side
const bodyAt=(x,z)=>{const g=1-(1-sure(x))*sst(0,.1,-z);return g*(Math.min(1,z<0?Math.hypot(x,z):Math.abs(x))+past(z))};
const headAt=(x,z)=>Math.min(1,Math.abs(x)/.65+sure(x)*past(z))+sure(x)*(1-sst(.1,.7,z)+past(z));
async function decode(defs,parts,box,size=920){
 const i=new Image(),src='<svg xmlns="http://www.w3.org/2000/svg" width="'+size+'" height="'+size+'" viewBox="'+box.join(' ')+'"><defs>'+defs+'</defs>'+parts+'</svg>';
 if(/NaN|Infinity/.test(src))throw Error('Non-finite SVG coordinate');
 i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(src);await i.decode();return i
}
// A dissolves into B without turning see-through where both are drawn
const dissolve=(a,b,w)=>'<g style="isolation:isolate"><g opacity="'+(1-w).toFixed(4)+'">'+a+'</g><g opacity="'+w.toFixed(4)+'" style="mix-blend-mode:plus-lighter">'+b+'</g></g>';
const own=(s,p='b_')=>s.replace(/(\bid="|url\(#|href="#)/g,'$1'+p);   // drawings in one SVG keep their own ids
// Eight neighbouring drawings share one SVG image: Chrome slows down with the square of the number of SVG images a page holds (8 characters: 14 s before the first frame).
async function strip(cells,size){
 const out=[];
 for(let k=0;k<cells.length;k+=8){
  const part=cells.slice(k,k+8),img=new Image();
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="'+size*part.length+'" height="'+size+'">'+part.map(({defs,art,box},j)=>own('<svg x="'+j*size+'" width="'+size+'" height="'+size+'" viewBox="'+box.join(' ')+'"><defs>'+defs+'</defs>'+art+'</svg>','k'+j+'_')).join('')+'</svg>');
  await img.decode();part.forEach((_,j)=>out.push([img,j*size,0,size,size]))
 }
 return out
}
function face(c,e,turn,lashes){
 const a=Math.abs(turn), blink=clamp(e.blink),joy=clamp(e.squint), lid=clamp((.91-e.open)*2.3), wide=clamp(e.wide);
 const oval=(x,y,w,h,color)=>{c.beginPath();c.ellipse(x,y,Math.max(.01,w),Math.max(.01,h),0,0,Math.PI*2);c.fillStyle=color;c.fill()};
 const stroke=(...args)=>{c.fillStyle=INK;c.fill(new Path2D(brush(...args).split('"')[1]))};
 c.lineCap='round';c.lineJoin='round';c.strokeStyle=INK;
 for(const s of [-1,1]){
  c.save();
  const far=turn*s>0,ex=s*34*(1-.18*a)*(far?1-.12*a:1),ey=-15;
  c.translate(ex,ey);c.scale(far?1-.28*a:1,1);
  const x=(e.lookX+turn*.45-s*e.cross*.4)*6,y=-e.lookY*5,h=(1-blink)*(1-joy)*(1-e.pinch),r=9+wide*10+Math.max(0,e.wide-1)*15;
  if(wide>0){c.globalAlpha*=wide;oval(0,0,r+2,(r+2)*h,INK);oval(0,0,r-2,(r-2)*h,'#fff');c.globalAlpha/=wide}
  if(h>.01){
    c.save();const cut=-15+lid*13;
    c.beginPath();c.rect(-25,cut*h,50,34*h);c.clip();
    oval(x,(y+1)*h,9-wide*4,(13.5-8*wide)*h,INK);
    if(!wide&&h>.78&&lid<.45)oval(x-3,(y-4)*h,2.5,3,'white');
    c.restore()
  }
  const l=Math.max(lid,joy,blink,e.pinch)*(1-wide*(1-blink));
  if(l>0){c.save();c.globalAlpha*=l;const tilt=e.lidTilt*6,yy=-2+8*joy;
   stroke(-s*17,yy+tilt,0,yy-21*joy+4*blink,s*17,yy-tilt,6.8);
   if(lashes)stroke(s*10,yy-tilt,s*18,yy-tilt,s*23,yy-tilt-6,4);
   c.restore()}
  const by=-23-e.browY*63-s*(2+8*e.browAsym)-7*wide,tilt=e.browTilt*11;
  stroke(-s*17,by+tilt,s*2,by-4-s*2-4*e.browA,s*18,by-tilt*.6,8+e.browA*1.6);
  c.restore()
 }
 c.save();c.translate(7*turn+e.mouthX*10,28);
 const w=Math.max(6,e.mw*122),o=clamp(e.mopen),h=o*39,curve=e.smile*Math.min(w*.7,14),skew=e.mouthX*5;
 const mouth=new Path2D();mouth.moveTo(-w,skew-curve*.46);mouth.quadraticCurveTo(0,curve*.93-h*.36,w,-skew-curve*.46);
 mouth.bezierCurveTo(w*.7,h+curve*.55,-w*.7,h+curve*.55,-w,skew-curve*.46);
 c.lineWidth=4.6;c.fillStyle=INK;c.fill(mouth);c.stroke(mouth);c.clip(mouth);
 if(e.teeth>.15&&o>.10){
  c.save();c.globalAlpha*=sst(.15,.5,e.teeth)*sst(.10,.38,o);
  const bottom=Math.min(5,h*.22)+(1.3*h-Math.min(5,h*.22))*sst(1.1,1.82,e.teeth);
  c.fillStyle='white';c.beginPath();c.moveTo(-w,-20);c.lineTo(w,-20);c.lineTo(w,bottom-curve*.4);c.quadraticCurveTo(0,bottom+curve*.6,-w,bottom-curve*.4);c.fill();
  c.lineWidth=1.3;c.globalAlpha*=sst(.95,1.66,e.teeth);for(let i=-1;i<=1;i++){c.beginPath();c.moveTo(w*i*.39,-9);c.lineTo(w*i*.39,bottom);c.stroke()}c.restore()
 }
 if(e.tongue>.01&&o>.07){c.save();c.globalAlpha*=(1-sst(1,1.65,e.teeth))*sst(.07,.32,o);oval(4,h*.71+curve*.45,w*.59,h*.28*e.tongue,'#dc6172');c.restore()}
 c.restore();
 if(e.sweat){c.save();c.globalAlpha*=e.sweat;oval(-63,10,6,10,INK);oval(-63,10,4,8,'#90daff');c.restore()}
}
export async function actor(ctx,spec,options={}){
 const {name,form='standard',hair='sidePart',hairColor,hat,pieces=[],outfit='suit',pal={},accents=[],height}=spec;
 if(!name)throw Error('Give every cast member a stable name');
 for(const [kind,values] of Object.entries({hat:hat?[hat]:[],hair:[hair],piece:pieces,outfit:[outfit],accent:accents}))
   for(const v of values)if(!library[kind].includes(v))throw Error('Unknown Rick '+kind+': '+v);
 const base=buildChar(wear({form,head:spec.head,outfit,outfitPal:pal,face:'standard',faceShadow:false},hair,
   {col:hairColor,hat,pieces,hatDrop:spec.hatDrop??-9,hatCol:spec.hatColor,pieceCol:spec.pieceColor}),400);
 const K=base.headK??1.5,top=base.bodyTop??333,bot=base.bodyBot??640,ground=base.ground??1010;
 const scale=height?height/(ground-top+178*K):.00191,R=100*K*scale;
 const half=(base.wBot??104)*scale,leg=(ground-bot)*scale+.062;
 const G={R,neck:.78,TL:(bot-top)*scale-.062,BW:half,shW:(base.wTop??74)*scale*.84,shDrop:.105,hipW:half*.36,
   th:(leg-.03)/1.94,sh:(leg-.03)/1.94,ankle:.03,wLimb:scale*18,wOut:.021,hand:scale*21,handL:.078,foot:.104,
   ua:R*1.09,fa:R*1.06,...spec.G};
 const marks={},sides=f=>Promise.all([-1,1].map(f));
 const bake=(part,[A,B,w])=>{
  const draw=o=>{const p=drawCharacter({...o,gcParts:true,meme:()=>({over:[]}),faceExtras:null});return {...p,art:p[part]}};
  const a=w<1&&draw(A),b=w>0&&draw(B),p=a||b,defs=a&&b?a.defs+own(b.defs):p.defs,art=a&&b?dissolve(a.art,own(b.art),w):p.art;
  return {defs,art,box:part==='head'?[p.cx-200*K,p.hy-230*K,400*K,400*K]:[p.cx-360,top-40,720,720]}};
 const heads=await sides(d=>strip(steps(HEAD).map(pos=>bake('head',turnedHead(base,d,pos))),920));
 const torsos=await sides(d=>strip(steps(BODY).map(pos=>bake('torso',turned(base,d,pos))),900));
 for(const n of accents){const m=MEMES[n](0,0);marks[n]=await decode(memeDefs(),m.over.join(''),[-170,-170,340,340],768)}
 const turn=(c,lists,K,pos,x,z,...box)=>{const b=over(x,z),a=c.globalAlpha,list=lists[x<0?0:1];
  if(b<.996)between(c,list,K,pos,...box);
  if(b>.004){c.globalAlpha=a*b;c.drawImage(...list.at(-1),...box);c.globalAlpha=a}};
 const rickArt={
   body(D){
    const {c,J,Q,r,f,pr}=D,P=pr(J.P.clone().addScaledVector(J.Pup,-.062)),N=Q.N;
    const len=Math.hypot(P.x-N.x,P.y-N.y),w=scale*(P.s+N.s)/2,sy=len/(bot-top);
    const x=J.Fc.dot(r),z=-J.Fc.dot(f);
    D.zline(P,N,half*2.25*P.s,(N.z+P.z)/2);
    c.save();c.translate(N.x,N.y);c.rotate(Math.atan2(P.x-N.x,N.y-P.y));c.scale(w,-sy);
    turn(c,torsos,BODY,bodyAt(x,z),x,z,-360,-40,720,720);c.restore()
   },
   head(D){
    const {c,cz,J,Q,r,u,f,S}=D,p=Q.Hc,z=-J.Fh.dot(f),x=J.Fh.dot(r),y=J.Fh.dot(u),sq=S.sq??1;
    cz.beginPath();cz.arc(p.x,p.y,G.R*p.s*1.48,0,Math.PI*2);cz.fillStyle=D.zc(p.z);cz.fill();
    c.save();c.translate(p.x,p.y);c.rotate(Math.atan2(-J.Uh.dot(r),J.Uh.dot(u)));
    c.scale(G.R*p.s*.01/sq,-G.R*p.s*.01*sq);turn(c,heads,HEAD,headAt(x,z),x,z,-200,-230,400,400);
    if(z>=-.37){
      c.translate(51*x,-35*y);c.scale(1-.18*Math.abs(x),1);c.globalAlpha=sst(-.37,.07,z);
      if(S.accent){if(!marks[S.accent])throw Error('Preload accent '+S.accent);c.drawImage(marks[S.accent],-170,-170,340,340)}
      else face(c,expr(S.E),x,spec.lashes??form==='lady')
    }
    c.restore()
   }
 };
 const p=make(ctx,{name,G,rickArt,armCol:INK,legCol:INK},options);
 const draw=p.draw;
 p.draw=(state,opt)=>{if(state.on!==false)p.mesh.userData.performed=true;return draw(state,opt)};
 p.mesh.userData.gurwoCast='rick-v1.1';return p
}
