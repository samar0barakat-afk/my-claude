import numpy as np,json,subprocess
from PIL import Image,ImageDraw,ImageFilter
import prep
prep.A.update({"uher1":("uher1",.45,.55,.95,"warm",.5),"tapev":("tape1",.5,.12,1,"warm",.9),"spk":("uher6",.5,.5,.9,"warm",.6)})
for k in("uher1","tapev","spk"):prep.one(k)
# silhouette: keep only the person
g=Image.open("girl.png");w,h=g.size;s=w/356
P=Image.new("L",(w,h));ImageDraw.Draw(P).polygon([(x*s,y*s) for x,y in[(0,55),(185,55),(196,185),(240,215),(252,150),(255,112),(275,106),(294,113),(299,148),(285,180),(280,268),(200,268),(200,560),(213,640),(196,641),(150,610),(140,680),(135,700),(118,735),(40,738),(40,690),(80,690),(90,560),(0,560)]],fill=255)
P=P.filter(ImageFilter.GaussianBlur(2));a=np.asarray(g).copy();a[...,3]=(a[...,3].astype(float)*np.asarray(P)/255);Image.fromarray(a).save("girl2.png");print(g.size)
# recorder graded, reels + body
r=np.asarray(Image.open("../ph/im/uher3.jpg").convert("RGB")).astype(float)/255
L=(r@[.21,.72,.07])[...,None];r=(L+(r-L)*.55)*[1.05,.94,.76]*.82
yy,xx=np.mgrid[:r.shape[0],:r.shape[1]]
def disc(cx,cy,R):
    m=np.clip(R-np.hypot(xx-cx,yy-cy),0,1);o=np.dstack([r,m]);b=o[int(cy-R)-2:int(cy+R)+3,int(cx-R)-2:int(cx+R)+3];return Image.fromarray((b.clip(0,1)*255).astype("uint8"),"RGBA")
disc(612,440,331).save("reelL.png");disc(1309,436,335).save("reelR.png")
Image.fromarray((r.clip(0,1)*255).astype("uint8")).save("g/rec.jpg",quality=90)
v=np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i","/home/user/my-claude/youtube/episodes/02-enfield/output/enfield-final.wav","-ac","1","-ar","16000","-f","f32le","-"],capture_output=True).stdout,"<f4")
n=len(v)//160;e=np.sqrt((v[:n*160].reshape(n,160)**2).mean(1));e=(e/np.percentile(e,99)).clip(0,1);json.dump([round(float(x),2) for x in e],open("env.json","w"));print(n)
S=json.load(open("../sub.json"));out=[]
for i,x in enumerate(S):
    st=x[0];nx=S[i+1][0] if i+1<len(S) else 396.0;k=min(int(nx*100),n)-1;lo=int((st+.5)*100)
    while k>lo and e[k]<.05:k-=1
    out.append([round(st-.05,2),round(min(nx-.05,k/100+.35),2),x[1]])
json.dump(out,open("subs.json","w"),ensure_ascii=False);print(max((b-a,t) for a,b,t in out),max(len(t) for _,_,t in out),min(b-a for a,b,_ in out))
M=json.load(open("../ph/meta.json"));C={}
for k,a in prep.A.items():
    m=M[a[0]];C[k]=[a[0]]
short={"hall1":"Adammoore426","chair1":"Jonathan Haeber","win1":"daryl_mitchell","hall2":"Patrick Fitzgerald","room1":"Raphael Panhuber","uher3":"Niels Persson / Anselm Rapp","uher5":"Huhu","uher2":"Zlois","tape1":"Sameer Verma","news1":"Loco Steve","marb1":"fotogalerie-freiburg","cam1":"Wilfredo Rodríguez","lonm":"Giuseppe Milo","proj2":"Papori Bora"}
cr={s:[short.get(s,m["by"]),m["lic"].replace("Public domain","ملكية عامة")] for s,m in M.items()}
json.dump({"src":{k:a[0] for k,a in prep.A.items()},"cr":cr},open("credits.json","w"),ensure_ascii=False)
