"""Compile audio/vo.wav + timeline.json + direction.json into deterministic mouth tracks."""
import json, sys, re
from pathlib import Path
import numpy as np
import soundfile as sf

def build(ep):
    plan=json.loads((ep/'direction.json').read_text('utf-8-sig'))
    words=json.loads((ep/'timeline.json').read_text('utf-8-sig'))['words']
    wav,sr=sf.read(ep/'audio/vo.wav',always_2d=True)
    mono=wav.mean(axis=1)
    cast={a:[] for a in plan['cast']}
    energy=lambda t: float(np.sqrt(np.mean(mono[max(0,int((t-.024)*sr)):max(1,int((t+.024)*sr))]**2)))
    used=set()
    for q in sorted(plan['quotes'],key=lambda q:q['first']):
        a,b=q['first'],q['last']
        if not 0<=a<=b<len(words) or used.intersection(range(a,b+1)): raise ValueError('Check quote indices '+str(q))
        used.update(range(a,b+1))
        start,end=words[a]['t0'],words[b]['t1']
        if not 0<=start<end<=len(wav)/sr+.04: raise ValueError('Re-time the voice track '+str(q))
        samples=cast[q['actor']]
        grid=np.arange(start,end,.02)
        raw=np.array([energy(t) for t in grid])
        rms=np.convolve(np.pad(raw,1),[.23,.54,.23],mode='valid')
        peak=max(np.percentile(rms,92),.0005)
        samples.append([round(start-.045,5),0,.13,0])
        j=a
        for t,r in zip(grid,rms):
            while j<b and t>=words[j]['t1']: j+=1
            w=words[j]
            token=re.sub('[^a-z]','',w['w'].lower())
            dt=t-w['t0']
            left=w['t1']-t
            width=.12 if re.search('oo|ou|ow|^w|^o',token) else .26 if re.search('ee|ea|i',token) else .2
            close=dt<0 or left<=0 or dt<.046 and token.startswith(('p','b','m')) or left<.043 and token.endswith(('p','b','m'))
            amp=0 if close else min(1,max(0,(r/peak-.07)*1.16))**.72
            samples.append([round(t,5),round(amp,4),width,1])
        samples.extend([[round(end,5),0,.13,1],[round(end+.05,5),0,.13,0]])
    for name,s in cast.items():
        if any(y[0]<=x[0] for x,y in zip(s,s[1:])): raise ValueError('Merge adjacent lines for '+name+' into one quote')
    # Compare register by ear and against the same narrator. Ignore weak/noisy frames.
    def estimate(section):
        pitches=[]
        for i in range(0,len(section)-int(.048*sr),int(.018*sr)):
            y=section[i:i+int(.048*sr):max(1,sr//10000)]
            y=(y-y.mean())*np.hanning(len(y))
            if np.mean(y*y)<1e-5: continue
            r=np.correlate(y,y,'full')[len(y)-1:]
            rate=sr/max(1,sr//10000)
            lo,hi=int(rate/355),int(rate/74)
            peaks=[j for j in range(lo,hi) if r[j]>.52*r[0] and r[j-1]<r[j]>=r[j+1]]
            if peaks: pitches.append(rate/max(peaks,key=lambda p:r[p]))
        return round(float(np.median(pitches))) if len(pitches)>=4 else None
    for q in plan['quotes']:
        a,b=words[q['first']]['t0'],words[q['last']]['t1']
        print(q['actor'],round(a,2),round(b,2),'approx median Hz',estimate(mono[int(a*sr):int(b*sr)]),'Listen for intent, pace and the return to narration.')
    import hashlib
    cast['_inputs']={f:hashlib.sha256((ep/f).read_bytes()).hexdigest() for f in ['direction.json','timeline.json','audio/vo.wav']}
    out=ep/'speech.json'
    out.write_text(json.dumps(cast,separators=(',',':'),allow_nan=False),encoding='utf8')
    print(out, {a:len(s) for a,s in cast.items() if a != '_inputs'})
if __name__=='__main__': build(Path(sys.argv[1]))

