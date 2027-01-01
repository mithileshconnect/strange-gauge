// Invalidate old light comparisons when the episode or shared display transform changes.
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
export function roomHash(ep){
 const h=createHash('sha256');
 const scan=(dir,top=false)=>{
  if(!fs.existsSync(dir))return;
  for(const f of fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){
   const p=path.join(dir,f.name);
   if(f.isDirectory()&&(!top||['cast','core','kit','materials','world','sets','props','assets'].includes(f.name)))scan(p);
   else if(f.isFile()&&/\.(?:m?js|html|json|png|webp|jpe?g|glb|gltf|ktx2)$/i.test(f.name)){
    const input=fs.readFileSync(p);h.update(p+'\0'+input.length+'\0').update(input);
   }
  }
 };
 scan(ep,true);scan(path.join('gw','look'));return h.digest('hex');
}
