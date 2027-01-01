// Example set. Coordinates in metres. Only the props that move stay unbatched.
import * as T from 'three';
import {G} from '../kit/mat.js';
import {lookState} from './gw_look.js';
import {practical,canvasMap,timber,wallPrint,seeded,halo,batchStill,contact,lightCue} from '../kit/practicals.js';

export async function workshop(ctx){
 const time=ctx.Q.get('hour')||'dusk',day=time==='day',night=time==='night',rnd=seeded(318),pi=Math.PI;
 const room=new T.Group();room.name='Morrow Clock Repair';ctx.scene.add(room);
 const look={key:day?[1,.84,.7]:night?[.37,.55,1]:[.95,.77,.71],keyI:day?4.55:night?1.19:1.27,
  sky:day?[.77,.84,1]:[.50,.66,1],ground:day?[.75,.56,.43]:[.51,.31,.26],air:day?.86:night?.49:.72,
  haze:{color:[.15,.22,.33],density:.014,max:.08},expo:day?1.12:1.42,bloom:.24,vig:.27,ao:[.88,.54],
  puppet:{key:[1,.97,.94],amb:[.77,.78,.95]},ink:{width:1.06,silK:.69,creaseK:.16,back:.19},night:night?1:0,label:'Clockmaker at closing time'};
 const sunThroughWindow=!ctx.Q.has('front');
 const dir=(sunThroughWindow?new T.Vector3(1.19,1.08,-2.08):new T.Vector3(-.69,.81,.63)).normalize();
 if(sunThroughWindow){
  look.key=day?[1,.7,.42]:night?[.27,.5,1]:[1,.585,.337];
  look.keyI=day?10.55:night?3.5:5.52;
  look.air+=.18;
 }
 await lookState(ctx,'clockroom',look,{base:'studio',sun:dir,shadow:{half:3.3,cx:0,cz:0,dist:12,near:4,far:21,bias:-.00022,normalBias:.004}});
 ctx.setState('clockroom');ctx.setShadow({cx:0,cz:0,half:3.3,dist:12,near:4,far:21,normalBias:.004,bias:-.00022});
 const group=(g,x=0,y=0,z=0)=>{const o=new T.Group();o.position.set(x,y,z);g.add(o);return o};
 const cache=new Map();
 function material(col,rough=.61,metal=0){
  if(col.isMaterial)return col;
  const key=[col,rough,metal].join();
  if(!cache.has(key))cache.set(key,new T.MeshStandardMaterial({color:col,roughness:rough,metalness:metal}));
  return cache.get(key)
 }
 function shape(g,geo,col,x,y,z){
  const m=new T.Mesh(geo,material(col));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m);return m
 }
 const cube=new T.BoxGeometry(),marble=new T.SphereGeometry(1,20,12),cyl=new T.CylinderGeometry(1,1,1,48);
 function box(g,c,x,y,z,w,h,d,bev=0){if(bev)return shape(g,G.rbox(w,h,d,bev,1),c,x,y,z);
   const o=shape(g,cube,c,x,y,z);o.scale.set(w,h,d);return o}
 function orb(g,c,x,y,z,r,h=r,d=r){const o=shape(g,marble,c,x,y,z);o.scale.set(r,h,d);return o}
 function post(g,c,x,y,z,r,h){const o=shape(g,cyl,c,x,y,z);o.scale.set(r,h,r);return o}
 function coin(g,c,x,y,z,r,h){const o=post(g,c,x,y,z,r,h);o.rotation.x=pi/2;return o}
 function ring(g,c,x,y,z,r,d){return shape(g,new T.TorusGeometry(r,d,7,56),c,x,y,z)}
 function card(g,c,x,y,z,w,h){const m=shape(g,new T.PlaneGeometry(w,h),c,x,y,z);m.castShadow=false;return m}
 function point(x,y,z,color,power,r){const l=new T.PointLight(color,power,r,2);l.position.set(x,y,z);room.add(l);return l}
 function bent(g,c,pts,r){return shape(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),26,r,8),c,0,0,0)}
 const gold=material('#d99943',.31,.52),brass=material('#fac679',.28,.42),dark=material('#432226',.56),rim=material('#63321d',.34,.32),
   ink='#211a29',blue=material('#114c50',.37,.14),red=timber({base:'#a63d26',grain:.65,rough:.43}),cream='#f3d497',
   walnut=timber({base:'#804126',seed:16,rough:.5}),cedar=timber({base:'#ad5d31',seed:89,rough:.51}),chest=timber({base:'#652e22',seed:22});
 // A small dial atlas, different aging and numbers for the back wall and close-up.
 const dialMat=[0,1,2].map(type=>new T.MeshStandardMaterial({roughness:.65,map:canvasMap(768,768,(c,w)=>{
   c.translate(w/2,w/2);const gr=c.createRadialGradient(-60,-80,44,0,0,387);
   const colors=type===0?['#fff6cb','#fce2ae','#b67e42']:type===1?['#375668','#153049','#10192a']:['#e6cfa9','#cbab83','#804a32'];
   for(let i=0;i<3;i++)gr.addColorStop([0,.76,1][i],colors[i]);c.fillStyle=gr;c.fillRect(-384,-384,768,768);
   const color=type===1?'#ffdc8a':'#432323';c.strokeStyle=color;c.fillStyle=color;
   for(const r of [123,132,337,369]){
     c.lineWidth=r===337?2:4;c.beginPath();c.arc(0,0,r,0,pi*2);c.stroke()
   }
   c.font='bold '+(type===1?76:91)+'px Georgia';c.textAlign='center';c.textBaseline='middle';
   for(let i=0;i<60;i++){
     const a=i*pi/30;c.save();c.rotate(a);c.fillRect(i%5?-2:-4,-365,i%5?4:8,i%5?14:31);c.restore();
     if(!(i%5))c.fillText(type===1?['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][i/5]:i/5||12,Math.sin(a)*253,-Math.cos(a)*253)
   }
   c.fillStyle=type===1?'#f7d190':'#8b5733';c.font='bold 26px Georgia';c.fillText('M O R R O W',0,67);
   for(let i=0;i<12;i++){c.rotate(pi/6);c.beginPath();c.ellipse(0,-94,4,10,0,0,2*pi);c.fill()}
 })}));
 function clock(g,x,y,z,r,h,style=0){
  const b=group(g,x,y,z);b.scale.setScalar(r);
  coin(b,chest,0,0,0,1.19,.3);coin(b,rim,0,0,.135,1.12,.19);coin(b,ink,0,0,.22,1.02,.03);
  ring(b,style===2?rim:gold,0,0,.19,1.098,.085);ring(b,brass,0,0,.247,1.015,.024);
  shape(b,new T.CircleGeometry(1,64),dialMat[style],0,0,.242).castShadow=false;
  for(const [k,len] of [[h,.54],[.8+h*.34,.8]]){
    const p=group(b,0,0,.268);p.rotation.z=k;const c=style===1?brass:ink;
    box(p,c,0,len*.395,0,.045,len,.033);
    ring(p,c,0,len*.72,.004,.063,.017);orb(p,c,0,len*.92,0,.038,.087,.018);
  }
  coin(b,gold,0,0,.31,.084,.09);orb(b,brass,0,0,.36,.041);
  if(style===0)for(let i=0;i<4;i++){let a=(i+.5)*pi/2;orb(b,cream,1.1*Math.cos(a),1.1*Math.sin(a),.275,.029)}
  return b
 }
 // Printed plaster, cornice and a recessed window with a real gap in the wall.
 const paper=wallPrint({base:'#295869',line:'#75a9a5',accent:'#dca955',repeat:[12,8]});
 box(room,paper,-1.33,2,-1.65,3.98,4.1,.2);box(room,paper,2.94,2,-1.65,2,4.1,.2);
 box(room,walnut,1.3,.57,-1.64,1.28,1.16,.2);box(room,walnut,1.3,3.86,-1.64,1.28,.74,.2);
 for(let i=-17;i<=17;i++)box(room,i%2?walnut:chest,i*.21,-.05,0,.208,.1,9);
 for(const [h,w,c] of [[1.07,.205,chest],[1.16,.027,gold],[3.39,.16,walnut],[3.28,.047,gold],[3.51,.08,cedar]])box(room,c,0,h,-1.43,8,w,.15,.01);
 // Outside at dusk. Two layers of rooftops shift against the sky during the move.
 const sky=new T.MeshBasicMaterial({map:canvasMap(256,1024,(c,w,h)=>{
   const g=c.createLinearGradient(0,0,0,h);const stops=day?['#429ae4','#9ddfff','#fff8dd','#ffceb2']:night?['#0e1140','#30408a','#595da3','#243467']:['#172757','#4e71c5','#e99cb4','#ffd284'];
   stops.forEach((s,i)=>g.addColorStop([0,.44,.71,1][i],s));c.fillStyle=g;c.fillRect(0,0,w,h)
 })});
 card(room,sky,1.8,3.3,-5.2,8,5);const star=new T.MeshBasicMaterial({color:'#ffe7b5'});
 for(let i=0;i<64;i++)orb(room,star,rnd()*5,1.54+rnd()*3.6,-5.12,.003+rnd()*.009).castShadow=false;
 for(let row=0;row<2;row++){
  const z=-4.1+row*.9,roof=new T.MeshBasicMaterial({color:row?'#182649':'#445486'});
  for(let i=0;i<14;i++){
   let x=i*.39-.75,y=1.48+.5*rnd()-.25*row;
   box(room,roof,x,y/2,z,.384,y,.47).castShadow=false;
   box(room,roof,x+.138,y+.11,z,.044,.25,.1).castShadow=false;
   for(let j=0;j<3;j++)if(rnd()<.57)box(room,star,x-.13+.118*j,y-.1,z+.24,.05,.081,.02).castShadow=false;
  }
 }
 for(const i of [0,1,2,3])box(room,i%3?dark:walnut,.66+.425*i,2.29,-1.42,i%3?.025:.095,2.46,.157,.006);
 for(const y of [1.18,1.98,2.87,3.44])box(room,walnut,1.3,y,-1.39,1.35,.051,.14,.006);
 box(room,cedar,1.3,1.12,-1.29,1.56,.091,.47,.018);box(room,brass,1.3,1.156,-1.054,1.53,.012,.014);
 point(1.05,2.32,-.67,day?'#baddff':'#71b3ff',day?6.5:6.28,3.6);
 // An assortment of clock cases. One long pendulum supplies quiet secondary motion.
 box(room,chest,-.054,2.19,-1.39,.61,1.54,.215,.05);
 box(room,'#122b37',-.054,2.19,-1.26,.48,1.39,.07,.04);
 for(const s of [-1,1]){box(room,gold,-.054+s*.235,2.13,-1.216,.014,1.1,.012);
   post(room,walnut,-.054+s*.284,2.14,-1.223,.031,1.17);orb(room,brass,-.054+s*.285,2.87,-1.23,.049)}
 for(const y of [1.445,2.88]){box(room,walnut,-.054,y,-1.32,.698,.071,.35,.014);box(room,brass,-.054,y+.03,-1.133,.664,.012,.015)}
 // Moon and four-point stars over the pendulum.
 for(let i=0;i<12;i++){
  const x=rnd()*.358-.232,y=rnd()*.508+1.556,l=.006+rnd()*.012;
  box(room,gold,x,y,-1.219,.004,l*2,.003);box(room,gold,x,y,-1.218,l*1.4,.004,.003)
 }
 const swing=group(room,-.054,2.316,-1.18);swing.userData.moves=true;
 box(swing,brass,0,-.269,0,.016,.553,.012);coin(swing,gold,0,-.535,0,.09,.02);ring(swing,brass,0,-.535,.014,.069,.006);
 clock(room,-.054,2.583,-1.14,.249,.92,1);
 for(const [ix,a] of [[-1.54,2.46,.234,1],[-1.316,2.265,.145,2],[-.692,2.99,.092,2],[-1.2,2.895,.176,1],[.471,2.918,.123,2],[.501,2.614,.081,1],[-.482,2.08,.091,1],[-.62,3.1,.117,1],[.115,3.114,.105,2]].entries()){
    let [x,y,r,type]=a;clock(room,x,y,-1.37,r,rnd()*6,type);
    if(ix%2===0)ring(room,gold,x,y+r*1.23,-1.389,r*.17,.009)
 }
 // Recessed drawers with brass pull frames, ivory tags, and tools in silhouette.
 box(room,dark,-.91,.96,-1.36,2.47,1.39,.45);
 for(let i=0;i<8;i++)for(let j=0;j<7;j++){
  let x=-2.02+i*.298,y=.422+j*.179,z=-1.144+(i===5&&j===5?.12:rnd()*.008);
  box(room,[walnut,cedar,chest][Math.floor(rnd()*3)],x,y,z,.29,.168,.138,.008);
  box(room,gold,x,y+.02,z+.074,.144,.058,.017,.006);box(room,'#e8c58e',x,y+.022,z+.085,.121,.033,.008);
  coin(room,rim,x,y-.031,z+.079,.027,.02);orb(room,brass,x,y-.031,z+.102,.02);
  for(let k=0;k<3;k++)box(room,'#664b2b',x-.028+.018*k,y+.02,z+.091,.009,.011,.002)
 }
 box(room,cedar,-.91,1.61,-1.278,2.57,.069,.588,.012);
 box(room,brass,-.91,1.63,-.981,2.52,.01,.013);
 for(let i=0;i<10;i++){
   const h=.16+rnd()*.24,x=-1.33+i*.083;
   const book=group(room,x,1.647,-1.188);book.rotation.z=i===9?-.138:0;
   box(book,[blue,chest,'#913928','#c49647','#324254'][i%5],0,h*.5,0,.078,h,.195,.005);
   for(const y of [.028,h-.023,h-.047])box(book,gold,0,y,.099,.076,.007,.005)
 }
 // A tilted repair drawing, pinned over the drawers.
 const bluePrint=new T.MeshStandardMaterial({map:canvasMap(576,400,(c,w,h)=>{
   c.fillStyle='#f1d699';c.fillRect(0,0,w,h);c.strokeStyle='#715d47';c.lineWidth=3;c.strokeRect(15,15,w-30,h-30);c.strokeRect(22,22,w-44,h-44);
   for(let i=0;i<3;i++){c.save();c.translate([174,348,354][i],[175,145,274][i]);for(let r of [17,64,81,103]){c.beginPath();c.arc(0,0,r/(i+1)**.4,0,pi*2);c.stroke()}
   for(let j=0;j<24;j++){c.rotate(pi/12);c.fillStyle='#715d47';c.fillRect(-4,81/(i+1)**.4,8,10)}c.restore()}
   c.font='italic 24px Georgia';c.fillText('Escapement   ·   No. 12',51,351)
 })});
 const note=card(room,bluePrint,-.332,1.88,-1.244,.35,.26);note.rotation.z=.103;orb(room,gold,-.321,1.985,-1.22,.016);
 // Slender warm brass suspensions, a rolled rim and frosted opal under each shade.
 const lamps=[];
 function pendant(x,y,z,aim,power){
  const g=group(room,x,y,z),glass=new T.MeshStandardMaterial({color:'#ffdda3',emissive:'#ffbb63',emissiveIntensity:4});
  post(g,ink,0,.85,0,.009,1.45);post(g,rim,0,.188,0,.046,.114);post(g,gold,0,.21,0,.051,.028);
  shape(g,G.lathe([[.225,.002],[.232,.015],[.211,.032],[.149,.063],[.133,.09],[.111,.117],[.07,.134],[.043,.159],[0,.159]],48),blue,0,0,0);
  for(const [r,h] of [[.232,.009],[.132,.088],[.059,.149]])ring(g,brass,0,h,0,r,.0065).rotation.x=pi/2;
  // Opal glass held by a brass cage, with the bright center set behind the rim.
  orb(g,glass,0,-.004,0,.207,.075,.207);
  post(g,rim,0,-.08,0,.032,.012);orb(g,brass,0,-.094,0,.016,.018,.016);
  for(let i=0;i<10;i++){
   const brace=group(g);brace.rotation.y=i*pi/5;
   bent(brace,gold,[[.21,.004,0],[.192,-.033,0],[.127,-.064,0],[.024,-.079,0]],.0027);
   orb(brace,brass,.206,.037,0,.006)
  }
  lamps.push(practical(ctx,room,{at:[x,y-.068,z],target:aim,source:.143,angle:.553,power,color:'#ffc47b',reach:2.88,
    haze:.216,length:1.27,glow:1.03,particles:35,seed:Math.round(100*y),bulb:glass,emission:6.4}))
 }
 pendant(-.724,2.31,-.44,[-.79,1.04,-1.37],4.6);
 pendant(.48,2.305,-.48,[.278,1.28,-1.2],3.6);
 // Counter. The tall front rail hides the join. Boards meet without checkerboard seams.
 const planks=['#95532b','#a05c32','#894622','#b26838'].map((base,i)=>timber({base,grain:1.3,seed:3101+i,rough:.48}));
 for(let i=0;i<7;i++)box(room,planks[i%4],0,.765,.226+i*.144,3.7,.096,.143,.0027);
 box(room,chest,0,.653,.72,3.67,.209,.862,.018);
 for(const [y,c,h] of [[.772,cedar,.075],[.728,brass,.012],[.594,gold,.008],[.554,walnut,.059]])box(room,c,0,y,1.16,3.72,h,.047,.004);
 for(let i=-8;i<=8;i++)orb(room,gold,i*.19,.653,1.156,.011);
 for(const s of [-1,1])box(room,walnut,s*.726,.295,.996,.137,.591,.141,.018);
 // A banker's task lamp with a warm pool that reaches the carved clock.
 // A fine inlaid line and repeated brass stars along the front rail.
 for(let i=-6;i<=6;i++){
   const ox=.19*i+.095;
   for(let k=0;k<4;k++){
    const a=k*pi/2;orb(room,gold,ox+.017*Math.sin(a),.653+.012*Math.cos(a),1.157,.004,.01,.004).rotation.z=-a
   }
 }
 const task=group(room,-1.086,.82,.659);
 post(task,rim,0,.029,0,.099,.048);post(task,gold,0,.051,0,.083,.013);post(task,blue,0,.07,0,.064,.035);
 bent(task,gold,[[0,.061,0],[0,.344,0],[.024,.45,0],[.129,.493,0],[.219,.436,0]],.012);
 const bell=group(task,.205,.437,.004);bell.rotation.z=.9;
 shape(bell,G.lathe([[.116,-.108],[.122,-.094],[.095,-.086],[.065,.003],[.04,.013],[0,.013]],36),blue,0,0,0);
 ring(bell,brass,0,-.1,0,.117,.006).rotation.x=pi/2;
 const filament=new T.MeshStandardMaterial({color:'#fff4de',emissive:'#ffbe72',emissiveIntensity:5});orb(bell,filament,0,-.105,0,.111,.037,.111);
 lamps.push(practical(ctx,room,{at:[-.767,1.167,.683],target:[-.281,.814,.791],source:.082,power:3.12,angle:.534,
   penumbra:.85,reach:1.45,glow:.43,haze:.113,particles:18,length:.64,bulb:filament,color:'#ffbd70'}));
 const bounce=point(.27,.994,1.24,'#ffb569',.095,1.45);
 const key=point(-.27,1.54,1.154,'#ffd294',.92,1.85);
 // Clock shell and doors. All numbers here are local to the original clock.
 const clockBox=group(room,0,.8155,.585);clockBox.scale.setScalar(.85);
 box(clockBox,walnut,0,.261,0,.43,.502,.244,.012);box(clockBox,red,0,.273,.124,.393,.45,.013,.004);
 box(clockBox,chest,0,.022,0,.51,.044,.32,.008);box(clockBox,gold,0,.047,0,.47,.012,.28,.003);
 box(clockBox,walnut,0,.059,0,.445,.014,.269,.003);
 contact(room,[0,.814,.585],.655,.45,.82);
 for(let s of [-1,1]){
  box(clockBox,gold,.19*s,.277,.138,.014,.44,.012,.003);
  box(clockBox,blue,.126*s,.554,0,.355,.055,.345,.006).rotation.z=-s*.57;
  box(clockBox,brass,.135*s,.531,.168,.312,.009,.014,.002).rotation.z=-s*.57;
  for(let j=0;j<4;j++)orb(clockBox,brass,s*.166,.14+j*.069,.143,.008);
  post(clockBox,rim,s*.202,.27,.137,.017,.392);
  for(const y of [.079,.109,.391,.444])post(clockBox,brass,s*.202,y,.137,.022,.012);
  for(let i=0;i<5;i++){const leaf=orb(clockBox,i%2?gold:brass,.146*s+Math.sin(i*1.256)*.022,.403+Math.cos(i*1.256)*.022,.143,.007,.015,.004);leaf.rotation.z=-i*1.256}
 }
 box(clockBox,walnut,0,.495,0,.196,.175,.235,.006);box(clockBox,red,0,.531,.12,.147,.116,.015);
 clock(clockBox,0,.22,.135,.132,-1.03);
 // Gold filigree is inset into the four corners, alongside carved ribs.
 for(const s of [-1,1]){
  const line=group(clockBox,s*.127,.088,.14);
  bent(line,brass,[[-s*.047,-.013,0],[s*.021,-.011,0],[s*.046,0,0],[s*.043,.024,0],[s*.033,.019,0]],.0025);
  for(let j=0;j<3;j++)orb(line,gold,s*(-.012+j*.014),.001+j*.006,.001,.004,.011,.004).rotation.z=-s*.61;
  for(const y of [.419,.502]){const sp=group(clockBox,s*.17,y,.149);orb(sp,brass,0,0,0,.004,.006,.003)}
 }
 for(let s of [-1,1])for(let i=1;i<7;i++){
  const x=s*(.048+i*.032),y=.62-.649*Math.abs(x);
  orb(clockBox,gold,x,y,.163,.005)
 }
 box(clockBox,ink,0,.46,.138,.203,.16,.016);
 const crest=group(clockBox,0,.581,.159);
 for(let i=0;i<8;i++){const p=group(crest);p.rotation.z=i*pi/4;orb(p,gold,0,.026,0,.005,.013,.004)}
 orb(crest,brass,0,0,.005,.018);orb(crest,blue,0,0,.017,.011);
 const doors=[-1,1].map(s=>{const g=group(clockBox,.1*s,.46,.147);g.userData.moves=true;
   box(g,blue,-s*.05,0,0,.099,.159,.018,.004);
   for(let j=0;j<3;j++)box(g,'#183036',-s*(.024+j*.024),0,.01,.003,.14,.002);
   for(const y of [-.049,.049]){box(g,gold,-s*.025,y,.011,.05,.012,.005);orb(g,brass,-s*.043,y,.014,.005)}
   orb(g,brass,-s*.083,0,.012,.009);return g});
 const dog=group(clockBox,0,.46,.15);dog.userData.moves=true;
 orb(dog,'#d5833d',0,0,0,.082,.078,.079);
 const ears=[];
 for(const s of [-1,1]){
  ears.push(orb(dog,'#583426',s*.077,.006,.004,.026,.066,.034));
  orb(dog,ink,s*.03,.018,.07,.011,.014,.008);orb(dog,'#ffffff',s*.03-.003,.022,.077,.003);
 }
 const jaw=orb(dog,ink,0,-.04,.074,.027,.014,.018);
 orb(dog,'#fff1c8',0,-.019,.069,.04,.027,.031);orb(dog,ink,0,-.006,.099,.019,.014,.012);
 const gleam=halo(clockBox,[0,.43,.214],'#ffbc53',.45,0);
 // The repair bench carries an opened watch, its parts, a drawing and a pencil.
 function gear(x,z,r,k){
   const g=group(room,x,.822,z);g.rotation.x=-pi/2;g.rotation.z=x*2;g.scale.setScalar(r);
   ring(g,gold,0,0,0,.8,.09);coin(g,rim,0,0,0,.255,.195);ring(g,brass,0,0,.09,.18,.06);
   for(let j=0;j<k;j++){const a=j*2*pi/k;box(g,gold,.92*Math.cos(a),.92*Math.sin(a),0,.161,.15,.113).rotation.z=a}
   for(let j=0;j<3;j++)box(g,gold,0,0,0,.09,1.59,.092).rotation.z=j*pi/3;
   contact(room,[x,.814,z],r*2.8,r*2.6,.52)
 }
 for(const v of [[-.304,.751,.051,14],[-.421,.704,.067,18],[-.371,.859,.039,11],[-.548,.815,.074,16],[.271,.887,.054,14],[.343,.758,.035,11]])gear(...v);
 const diagram=card(room,bluePrint,.554,.816,.752,.302,.22);diagram.rotation.order='YXZ';diagram.rotation.x=-pi/2;diagram.rotation.y=-.236;
 const pencil=group(room,.575,.83,.808);pencil.rotation.y=.32;pencil.rotation.z=1.56;
 post(pencil,'#e7aa39',0,0,0,.009,.23);post(pencil,brass,0,-.11,0,.01,.02);post(pencil,red,0,-.13,0,.009,.019);
 shape(pencil,new T.ConeGeometry(.01,.038,12),cream,0,.131,0);
 const watch=group(room,.39,.838,.485);watch.rotation.x=-1.33;watch.rotation.z=-.475;clock(watch,0,0,0,.085,-.64,1);
 ring(watch,gold,0,.113,0,.017,.004);contact(room,[.39,.815,.5],.3,.22,.58);
 const jar=group(room,.716,.814,.421);
 post(jar,blue,0,.089,0,.077,.178);post(jar,gold,0,.174,0,.082,.014);post(jar,rim,0,.015,0,.08,.013);
 for(let j=0;j<28;j++){
  const a=j*pi/14;post(jar,'#23565b',.077*Math.cos(a),.086,.077*Math.sin(a),.003,.126)
 }
 for(let i=0;i<6;i++){const pen=group(jar,0,.134,0);pen.rotation.z=i*.142-.366;pen.rotation.x=.13*Math.cos(i*4);
  post(pen,[walnut,red,gold][i%3],0,.068,0,.009,.225+rnd()*.084)}
 contact(room,[.716,.815,.421],.282,.223,.61);
 const saved=batchStill(room);room.userData.savedDrawCalls=saved;room.userData.lights=lamps.length;
 // A demonstration cue. The shop loses power for the pause before the last bark.
 const circuit=ctx.Q.get('switch')==='1'?lightCue([[4.52,1],[4.66,0],[5.36,0],[5.53,1]]):()=>1;
 const lampScale=Number(ctx.Q.get('practicals')??1);
 return (t,cast=[])=>{
  const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
  const pop=smooth((t-1.53)/.17)-smooth((t-2.24)/.24)+smooth((t-5.39)/.17);
  const open=smooth((t-1.4)/.17)-smooth((t-2.47)/.15)+smooth((t-5.25)/.16);
  const bark=[1.71,2.02,5.59].reduce((s,x)=>s+Math.exp(-((t-x)**2)/.003),0);
  dog.visible=pop>.001;dog.position.z=.087+.174*pop+.04*bark;dog.scale.setScalar(pop);
  jaw.scale.y=.009+bark*.025;jaw.position.y=-.04-bark*.016;dog.rotation.x=-.34*bark;dog.rotation.z=.11*Math.sin(t*6);
  for(let j=0;j<2;j++){doors[j].rotation.y=(j?1:-1)*open*2.18;ears[j].rotation.z=(j?1:-1)*(.23+bark*.83)}
  swing.rotation.z=.215*Math.sin(2*pi*t/1.58+.71);
  const power=(day?.24:night?.74:1)*circuit(t);
  for(const lamp of lamps)lamp.update(t,power);
  // Use the rig's existing light tint, leaving the drawing and motion untouched.
  const level=Math.max(0,Number.isFinite(lampScale)?lampScale:1)*circuit(t);
  for(const [i,p] of cast.entries()){
   const tint=p.mesh.material.uniforms.tint.value; p.mesh.material.uniforms.shCol.value.setRGB(...(day?[.84,.87,.97]:night?[.76,.81,.95]:[.94,.919,.952]));
   if(day)tint.setRGB(.966,.955,.921);
   else if(night)tint.setRGB(...(i?[.84,.877,.99]:[.978,.844,.733]));
   else tint.setRGB(...(i?[.955,.923,.958]:[.988,.919,.841]));
   if(!day&&level<1)tint.setRGB(.666+(tint.r-.666)*level,.762+(tint.g-.762)*level,.973+(tint.b-.973)*level);
  }
  key.intensity=(1.27+.45*pop)*(day?.24:night?.74:1)*level;
  bounce.intensity=key.intensity*.12;
  gleam.material.opacity=(.16*pop+.13*bark)*key.intensity*.79
 }
}

