# big subtitles for the Shorts, one spoken phrase at a time. run from the build dir: shorts_subs.py WORK -> shorts_subs.json
import json,sys,os,numpy as np
WK=sys.argv[1];P=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"shorts.json")))
r=json.load(open(WK+"/rows.json"));T=[x.strip() for x in open(WK+"/lines.txt") if x.strip()];v=np.load("v.npy")
JOIN={6,113,115,183,209}                                   # short phrases shown together with the one before
SPLIT={13:"من بدري",116:"جامدة",179:"موريس،",189:"بيه"}      # long phrases: first part ends with these words
LINE={12:"دي",180:"سنة",212:"خاص"}                       # line break after these words, so a pair is not pulled apart
T=[t.replace(LINE[i]+" ",LINE[i]+"\n",1) if i in LINE else t for i,t in enumerate(T)]
def dip(a,b,k):                                            # quietest 40 ms near the expected point
    t=a+(b-a)*k;c=np.arange(max(a+.3,t-.3),min(b-.3,t+.3),.01);e=[float((v[int((x-.02)*48000):int((x+.02)*48000)]**2).mean())*(1+4*abs(x-t)) for x in c];return round(float(c[int(np.argmin(e))]),2)
out={}
for s in P:
    at=0.;S=[]
    for x,y in s["cuts"]:
        O=[]
        for i,q in enumerate(r):
            if not(q[0]>=x and q[1]<=y):continue
            if i in SPLIT:
                k=T[i].index(SPLIT[i])+len(SPLIT[i]);m=dip(q[0],q[1],k/len(T[i]));O+=[[q[0],m,T[i][:k]],[m,q[1],T[i][k:].strip()]]
            elif i in JOIN:O[-1][1]=q[1];O[-1][2]+=" "+T[i]
            else:O.append([q[0],q[1],T[i]])
        for i,(a,b,t) in enumerate(O):
            nx=O[i+1][0]-.05 if i+1<len(O) else y
            S.append([round(max(0,a-.05-x)+at,2),round(min(nx,b+.35)-x+at,2),t])
        at+=y-x
    out[s["id"]]=S;print(s["id"],len(S),"shortest",round(min(b-a for a,b,_ in S),2),"most letters per second",round(max(len(t)/(b-a) for a,b,t in S),1),"overlaps",sum(S[i][1]>S[i+1][0]+.001 for i in range(len(S)-1)))
    for a,b,t in S:print("  ",a,b,t.replace("\n"," / "))
json.dump(out,open("shorts_subs.json","w"),ensure_ascii=False)
