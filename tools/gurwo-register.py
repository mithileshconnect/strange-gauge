"""Audition character register changes on one local narrator. Never modifies the dry take."""
import json, subprocess, sys
from pathlib import Path
import numpy as np
import soundfile as sf

def audition(ep):
    dry=ep/'audio/vo.wav'
    plan=json.loads((ep/'direction.json').read_text('utf-8-sig'))
    words=json.loads((ep/'timeline.json').read_text('utf-8-sig'))['words']
    x,sr=sf.read(dry,always_2d=True,dtype='float32')
    y=x.copy()
    stop=0
    used=0
    for q in sorted(plan['quotes'],key=lambda v:v['first']):
        shift=float(q.get('semitones',0))
        if not shift: continue
        if not -6<=shift<=6: raise ValueError('Use a register shift within six semitones for this audition.')
        a,b=q['first'],q['last']
        if not 0<=a<=b<len(words) or q.get('actor') not in plan['cast']:raise ValueError(q)
        start,end=round(words[a]['t0']*sr),round(words[b]['t1']*sr)
        if not stop<=start<end<=len(x):raise ValueError('Check overlap and take length '+str(q))
        stop=end
        pad=int(.20*sr)
        sample=np.pad(x[start:end],((pad,pad),(0,0)))
        fmt=['-f','f32le','-ar',str(sr),'-ac',str(x.shape[1])]
        cmd=['ffmpeg','-v','error',*fmt,'-i','pipe:0','-af','rubberband=pitch='+str(2**(shift/12))+':formant=preserved:pitchq=quality',*fmt,'pipe:1']
        out=subprocess.run(cmd,input=sample.astype('<f4').tobytes(),stdout=subprocess.PIPE,check=True)
        part=np.frombuffer(out.stdout,dtype='<f4').reshape(-1,x.shape[1])[pad:pad+end-start]
        if len(part)!=end-start or not np.all(np.isfinite(part)): raise ValueError('Unexpected audio filter output')
        level=np.sqrt(np.mean(x[start:end]**2)/max(1e-10,np.mean(part**2)))
        ix=np.arange(len(part))
        fade=np.clip(np.minimum(ix,len(ix)-1-ix)/(.018*sr),0,1)[:,None]
        y[start:end]=x[start:end]*(1-fade)+fade*part*min(1.5,level)
        used+=1
    if not used: raise ValueError('Add semitones to at least one quote for an audition')
    dest=ep/'audio/vo_audition.wav'
    peak=np.max(abs(y))
    sf.write(dest,y/max(1,peak/.986),sr,subtype='PCM_24')
    print(dest,used,'adjusted quotations, duration',round(len(y)/sr,3),'s. Dry take unchanged.')
if __name__=='__main__':audition(Path(sys.argv[1]))
