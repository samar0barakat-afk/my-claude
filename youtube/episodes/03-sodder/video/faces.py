# five faded, faceless old-photo portraits (no real person) + one young man; drawn soft so they read as worn prints
import numpy as np,sys
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
W,H=600,780;R=np.random.default_rng(45)
def L(shapes,b):
    i=Image.new("L",(W,H));d=ImageDraw.Draw(i)
    for s,p in shapes:
        if s=="rounded_rectangle":d.rounded_rectangle(p[:4],radius=p[4],fill=255)
        elif s=="chord":d.chord(p[:4],p[4],p[5],fill=255)
        else:getattr(d,s)(p,fill=255)
    return nd.gaussian_filter(np.asarray(i)/255.,b)
def put(a,m,v):return a*(1-m)+v*m
def noise(s):n=nd.gaussian_filter(R.standard_normal((H,W)),s);return n/n.std()
def face(o):
    yy,xx=np.mgrid[:H,:W];x=(xx-300)/300;y=(yy-330)/330
    a=.50+.10*x-.10*np.hypot(x,y)+.02*noise(60)
    s=o["s"];hy=330;fw,fh=int(112*s),int(148*s);cx=300+o.get("dx",0)
    long=o["hair"]in("long","bob","braid")
    # back hair
    if o["hair"]=="long":a=put(a,L([("ellipse",(cx-fw*1.36,hy-fh*1.25,cx+fw*1.36,hy+fh*.6)),("rounded_rectangle",(cx-fw*1.34,hy-fh*.3,cx+fw*1.34,hy+fh*1.5,60))],9),o["hc"])
    if o["hair"]=="bob":a=put(a,L([("ellipse",(cx-fw*1.42,hy-fh*1.27,cx+fw*1.42,hy+fh*.98))],9),o["hc"])
    # shoulders, neck
    sh=int(o["w"]);a=put(a,L([("ellipse",(cx-sh,hy+fh*1.36,cx+sh,hy+fh*1.36+560)),("rectangle",(cx-sh*.6,hy+fh*1.8,cx+sh*.6,H))],6),o["cloth"]+.05*x)
    a=put(a,L([("rounded_rectangle",(cx-fw*.47,hy+fh*.55,cx+fw*.47,hy+fh*1.56,30))],7),.55)
    if o["col"]=="round":a=put(a,L([("ellipse",(cx-fw*1.05,hy+fh*1.32,cx-2,hy+fh*1.78)),("ellipse",(cx+2,hy+fh*1.32,cx+fw*1.05,hy+fh*1.78))],4),.70)
    else:
        a=put(a,L([("polygon",[(cx-fw*.55,hy+fh*1.22),(cx-fw*.95,hy+fh*1.55),(cx-fw*.35,hy+fh*1.98),(cx,hy+fh*1.62)]),("polygon",[(cx+fw*.55,hy+fh*1.22),(cx+fw*.95,hy+fh*1.55),(cx+fw*.35,hy+fh*1.98),(cx,hy+fh*1.62)])],4),.68)
    # head: jaw + skull
    m=L([("ellipse",(cx-fw,hy-fh*.98,cx+fw,hy+fh*.62)),("ellipse",(cx-fw*.84,hy-fh*.35,cx+fw*.84,hy+fh))],5)
    if not long:a=put(a,L([("ellipse",(cx-fw*1.13,hy-fh*.16,cx-fw*.84,hy+fh*.26)),("ellipse",(cx+fw*.84,hy-fh*.16,cx+fw*1.13,hy+fh*.26))],5),.60)
    lit=.76-.17*np.clip((xx-cx)/fw,-.4,1.2)-.08*np.clip((yy-hy)/fh,-1,1)**2
    a=a*(1-m)+lit*m
    # features almost gone: only soft hollows
    def dk(sh,b,k):
        nonlocal a
        a=a*(1-k*L(sh,b))
    e=fw*.42;ey=hy+fh*.02
    dk([("ellipse",(cx-e-fw*.27,ey-fh*.13,cx-e+fw*.27,ey+fh*.10)),("ellipse",(cx+e-fw*.27,ey-fh*.13,cx+e+fw*.27,ey+fh*.10))],10*s,.46*o.get("f",1))
    dk([("ellipse",(cx-fw*.02,ey,cx+fw*.22,ey+fh*.40))],11*s,.17);dk([("ellipse",(cx-fw*.18,hy+fh*.33,cx+fw*.18,hy+fh*.42))],7*s,.26)
    dk([("ellipse",(cx-fw*.36,hy+fh*.53,cx+fw*.36,hy+fh*.63))],7*s,.36*o.get("f",1));dk([("ellipse",(cx-fw*.5,hy+fh*.95,cx+fw*.5,hy+fh*1.18))],10,.35)
    # front hair
    h=o["hair"];p=o.get("part",1)
    # hair = skull cap minus an off-centre forehead opening, with an uneven edge
    top=1.24 if h in("long","bob") else 1.17;wd=1.17 if h in("long","bob") else 1.09
    cap=L([("ellipse",(cx-fw*wd,hy-fh*top,cx+fw*wd,hy+fh*(.9 if h in("long","bob") else .52)))],7)
    jig=nd.gaussian_filter1d(R.standard_normal(W),16);jig=np.roll(jig/jig.std(),0)[None]*fh*.035
    oc=cx+p*fw*.20;ow=fw*(.90 if h in("long","bob") else 1.02);ot={"long":-.52,"bob":-.40,"short":-.50,"short2":-.62,"slick":-.66}[h]
    X=(xx-oc)/ow;Y=(yy-jig-(hy+fh*.75)-p*(xx-cx)*.16)/(fh*(.75-ot))
    op=1/(1+np.exp(-(1-np.sqrt(np.abs(X)**2.6+np.abs(np.minimum(Y,0))**2.2))*22))
    low=np.clip((yy-(hy+fh*(.75 if h in("long","bob") else .10)))/(fh*.12),0,1);hm=cap*(1-op)*(1-low)
    g=nd.gaussian_filter1d(R.standard_normal((H,W)),18,axis=0);g=nd.gaussian_filter1d(g,1.2,axis=1);g/=g.std()
    a=put(a,hm,o["hc"]+.045*g+.13*np.exp(-(((xx-cx+p*fw*.35)/(fw*.42))**2+((yy-hy+fh*.90)/(fh*.15))**2)))
    if h=="bob":a=put(a,L([("ellipse",(cx+fw*.72,hy-fh*.98,cx+fw*1.22,hy-fh*.66)),("ellipse",(cx+fw*.45,hy-fh*1.06,cx+fw*.85,hy-fh*.72))],4),.78)
    # print ageing
    a=nd.gaussian_filter(a,2.6);a=.20+a*.66;fade=np.clip(.5+.5*noise(70),0,1);a=a+(.72-a)*.30*fade
    a+=.022*noise(1.1)+.012*noise(3)
    for _ in range(9):
        x0=R.uniform(0,W);y0=R.uniform(0,H);l=R.uniform(60,360);t=R.normal(1.5,.25);i=Image.new("L",(W,H));ImageDraw.Draw(i).line((x0,y0,x0+l*np.cos(t),y0+l*np.sin(t)),fill=255,width=int(R.integers(1,3)));a+=nd.gaussian_filter(np.asarray(i)/255.,.7)*R.choice([.22,-.16])
    sp=(noise(4)>3.0);a+=nd.gaussian_filter(sp*1.,1.4)*.16
    e=np.minimum.reduce([xx,W-1-xx,yy,H-1-yy]);a=np.where(e<20,.84+.02*noise(1.2)[...],a);a*=1-.18*np.clip(1-e/90,0,1)*(e>=20)
    rgb=np.clip(a,0,1)[...,None]*np.array([1.03,.95,.80]);return Image.fromarray((np.clip(rgb,0,1)*255).astype("uint8"))
K=[dict(s=1.06,hair="short",hc=.13,w=255,cloth=.27,col="pt",dx=4),dict(s=1.0,hair="long",hc=.16,w=225,cloth=.36,col="round",dx=-6,part=-1),dict(s=.96,hair="short2",hc=.19,w=215,cloth=.42,col="pt",dx=8,part=-1),dict(s=.95,hair="bob",hc=.22,w=205,cloth=.30,col="round",dx=-4),dict(s=.90,hair="bob",hc=.30,w=185,cloth=.50,col="round",dx=3,part=-1)]
if __name__=="__main__":
    for i,o in enumerate(K):face(o).save(f"kid{i+1}.png")
    face(dict(s=1.12,hair="slick",hc=.11,w=290,cloth=.20,col="pt",dx=0,f=.9)).save("young.png")
    S=Image.new("RGB",(6*300,390))
    for i in range(5):S.paste(Image.open(f"kid{i+1}.png").resize((300,390)),(i*300,0))
    S.paste(Image.open("young.png").resize((300,390)),(1500,0));S.save("faces.png")
    for n in ["kid1","kid2","kid3","kid4","kid5","young"]: # darker copies with more contrast, used by the scenes and the thumbnail
        a=np.asarray(Image.open(n+".png").convert("RGB")).astype(float)/255;Image.fromarray((np.clip((a-.20)/.58,0,1)**.95*.80*255).astype("uint8")).save(n+"d.png")
