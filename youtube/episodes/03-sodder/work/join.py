# build the voice from the chosen take of every phrase. originals are only read.
# phrases = sound islands of the raw files; edges are trimmed so breaths and throat noises stay out; gaps are clean.
import json,sys,numpy as np,soundfile as sf,glob,re
SR=48000
P=[json.loads(l.split("SEG ",1)[1]) for f in("a1.txt","a2.txt","a3.txt") for l in open(f) if l.startswith("SEG")]
for l in open("log0.txt"):
    m=re.match(r"1 ([\d.]+) ([\d.]+) (-[\d.]+) ([\d.]+) (.*)",l)
    if m and float(m[1])<208.9: P.append([1,float(m[1]),float(m[2]),float(m[3]),float(m[4]),m[5]])
P.sort(key=lambda p:(p[0],p[1])); DROP=json.load(open("drop.json")); GAP=json.load(open("gap.json"))
K=[p for p in P if p[3]>-44 and not any(p[0]==f and a<=p[1]<=b for f,a,b in DROP)]
X={i:sf.read(f"h{i}.wav",dtype="float32")[0] for i in(1,2,3)}; FR={i:np.load(f"fr{i}.npy") for i in(1,2,3)}
def edges(i,s,e):
    f=FR[i]; a=int((s-.016)*100); b=min(int((e-.016)*100)+1,f.shape[1]); en,hi,lo,v=f[:,max(a,0):b]
    core=(((v>.45)&(en>-52))|(en>-43)); k=np.flatnonzero(core)
    if not len(k): return s,e
    a0,b0=k[0],k[-1]; q=a0
    while q>0 and a0-q<14 and en[q-1]>-60: q-=1
    z=b0
    if len(en)-1-b0<=35 and f"{i}:{s}" not in("1:66.14","1:218.14"): z=len(en)-1  # final t/s/h releases sit after a short closure: keep them
    return s+q*.01-.015,s+(z+1)*.01+.05
out=[np.zeros(int(.25*SR),"f4")];T=.25;rows=[];prev=None
for p in K:
    a,b=edges(*p[:3])
    if prev:
        if prev[0]==p[0]: g=a-prev[2]; g=max(.09,g if g<.65 else min(1.25,.65+.22*(g-.65)))
        else: g=.9
        # a dropped take in between makes the raw gap meaningless
        if prev[0]==p[0] and any(q[0]==p[0] and prev[1]<q[1]<p[1] for q in P if q not in K and q[3]>-44): g=.7
        g=GAP.get(f"{p[0]}:{p[1]}",g); out.append(np.zeros(int(g*SR),"f4")); T+=int(g*SR)/SR
    x=X[p[0]][int(a*SR):int(b*SR)].copy(); n=int(.015*SR); x[:n]*=np.linspace(0,1,n)**2; m=int(.045*SR); x[-m:]*=np.linspace(1,0,m)**2
    rows.append([round(T,2),round(T+len(x)/SR,2),p[5],p[0],round(a,2),round(b,2)]); out.append(x); T+=len(x)/SR; prev=(p[0],p[1],b)
L=[10*np.log10((o[np.abs(o)>10**(-50/20)]**2).mean()) if len(o)>0 and (np.abs(o)>10**(-50/20)).any() else None for o in out]
md=np.median([l for l in L if l]); out=[o if l is None else o*10**(np.clip((md-l)*.5,-3,3)/20) for o,l in zip(out,L)]
out.append(np.zeros(int(.6*SR),"f4")); y=np.concatenate(out); sf.write("voice_raw.wav",y,SR,subtype="FLOAT"); json.dump(rows,open("rows.json","w"),ensure_ascii=False)
print(len(P),"phrases,",len(K),"kept,",round(len(y)/SR,1),"s =",f"{int(len(y)/SR//60)}:{int(len(y)/SR%60):02d}")
