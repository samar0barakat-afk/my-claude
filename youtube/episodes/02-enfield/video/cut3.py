# widen/smooth the braids figure: mirror the clean shoulder, soft hair gaps; extend the man's base so no cut line shows
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
A=np.asarray(Image.open("braids.png"))[...,3]/255.;h,w=A.shape;s=w/620.  # coords below = contact-sheet pixels
cx=300;W=int(860*s);H=int(830*s);off=int((430-cx)*s)
o=np.zeros((H,W));hd=A.copy();yy,xx=np.mgrid[:h,:w]
hd[(yy>400*s)&((xx<172*s)|(xx>490*s))]=0
hd[(yy>452*s)]=0;pt=int(30*s);o[:h,off:off+w]=hd
i=Image.new("L",(W,H));d=ImageDraw.Draw(i)
R=[(0,372),(52,380),(78,412),(120,436),(175,452),(232,478),(275,520),(305,585),(325,680),(338,800)]
from scipy.interpolate import PchipInterpolator as Pc
t=np.linspace(0,9,200);px=Pc(range(10),[p[0] for p in R])(t);py=Pc(range(10),[p[1] for p in R])(t)
L=[((430+x)*s,y*s) for x,y in zip(px,py)]+[((430-x*1.02)*s,(y+3)*s) for x,y in list(zip(px,py))[::-1]]
d.polygon(L,fill=255)
o=np.maximum(o,np.asarray(i)/255.)
# neck visible between braids: reopen gaps with rounded edges
g=Image.new("L",(W,H));d=ImageDraw.Draw(g)
for q in([(322,302),(340,298),(344,330),(341,362),(330,392),(322,402),(317,380),(313,350)],[(566,318),(584,306),(590,330),(592,370),(590,410),(578,414),(556,404),(538,388),(526,372),(532,350),(548,334)]):d.polygon([(x*s,y*s) for x,y in q],fill=255)
g=nd.gaussian_filter(np.asarray(g)/255.,7*s/1.6);o*=1-((g-.4)/.2).clip(0,1)
b=nd.gaussian_filter(np.pad(o,((200,0),(0,0))),13*s)[200:];b=((b-.44)/.12).clip(0,1);wt=((250*s-np.arange(H))/(40*s)).clip(0,1)[:,None];o=o*(1-wt)+b*wt;TOP=1
o=nd.gaussian_filter(o,2.6);o=((o-.3)/.4).clip(0,1);o=nd.gaussian_filter(o,1.2)
o=np.vstack([np.zeros((pt,W)),o[:H-pt]]);z=np.zeros((H,W,4),"uint8");z[...,3]=o*255;Image.fromarray(z).save("braids2.png");print(W,H)
M=np.asarray(Image.open("man.png"))[...,3];y=int(M.shape[0]*.955);row=M[y].astype(float);ex=[];n=700
for k in range(n):
    m=1+.10*np.sqrt(k/n);ex.append(np.interp((np.arange(len(row)+300)-150-len(row)/2)/m+len(row)/2,np.arange(len(row)),row,left=0,right=0))
z=np.vstack([np.pad(M[:y],((0,0),(150,150))),np.array(ex)]);z=np.concatenate([z[:y-30],nd.gaussian_filter(z[y-30:],6)]);q=np.zeros(z.shape+(4,),"uint8");q[...,3]=z.clip(0,255);Image.fromarray(q).save("man2.png");print(q.shape,"head scale",y/q.shape[0])
