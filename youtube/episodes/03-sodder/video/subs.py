# subs.json + env.json + idx.json from the approved voice. run from build dir: subs.py WORK VOICE
import json,sys,subprocess,numpy as np
WK,VO=sys.argv[1:3]
r=json.load(open(WK+"/rows.json"));T=[x.strip() for x in open(WK+"/lines.txt") if x.strip()];assert len(r)==len(T)
END=604.5;O=[]
BREAK={20,50,61,77,81,84,155,171,173,182,190,198,231,240}   # keep a beat or a reveal on its own line
JOIN={21,51}
for i,(a,t) in enumerate(zip(r,T)):
    s,e=a[0],a[1]
    if i not in BREAK and O and (i in JOIN or len(O[-1][2])+1+len(t)<=46 and s-O[-1][1]<.55 and O[-1][2][-1] not in ".؟:»" and O[-1][3]<3):O[-1][1]=e;O[-1][2]+=" "+t;O[-1][3]+=1
    else:O.append([s,e,t,1])
S=[]
for i,(s,e,t,_) in enumerate(O):
    nx=O[i+1][0] if i+1<len(O) else END;S.append([round(s-.05,2),round(min(nx-.07,e+.35),2),t])
json.dump(S,open("subs.json","w"),ensure_ascii=False);json.dump([[round(x[0],2),round(x[1],2)] for x in r],open("idx.json","w"))
v=np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",VO,"-ac","1","-ar","16000","-f","f32le","-"],capture_output=True).stdout,"<f4")
n=len(v)//160;e=np.sqrt((v[:n*160].reshape(n,160)**2).mean(1));e=(e/np.percentile(e,99)).clip(0,1);json.dump([round(float(x),2) for x in e],open("env.json","w"))
d=[b-a for a,b,_ in S];print(len(S),"subs; longest text",max(len(t) for *_,t in S),"dur",min(d),max(d),"cps max",max(len(t)/(b-a) for a,b,t in S),"overlaps",sum(S[i][1]>S[i+1][0] for i in range(len(S)-1)))
for x in S[:12]:print(x)
