# reconstructed roadside billboard (labelled as a reconstruction): weathered blank board photo + faceless portraits + the sign's wording
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from scipy import ndimage as nd
from prep import grade,W,H
R=np.random.default_rng(3);B=Image.open("../im/bill2.jpg").convert("RGB")
x0,y0,x1,y1=322,205,1562,1100;pw,ph=x1-x0,y1-y0
F=lambda s:ImageFont.truetype("/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf",s)
def panel(lit=None):
    P=Image.new("RGB",(pw,ph),(226,214,186));d=ImageDraw.Draw(P);w=226;h=int(w*1.3);g=(pw-5*w)//6
    for i in range(5):
        k=Image.open(f"kid{i+1}.png").resize((w,h),Image.LANCZOS);k=k.point(lambda v:int(255*min(1,max(0,(v/255-.24)/.50))**.8))
        P.paste(k,(g+i*(w+g),46+[0,6,-3,4,-2][i]))
    y=386
    for s,z,c in(("WHAT WAS THEIR FATE?",92,(120,32,22)),("KIDNAPPED?  MURDERED?",70,(44,38,34)),("OR ARE THEY STILL ALIVE?",70,(44,38,34)),("$5,000 REWARD",112,(120,32,22))):
        f=F(z);b=d.textbbox((0,0),s,font=f);d.text(((pw-b[2]+b[0])/2,y),s,font=f,fill=c);y+=int(z*1.16)
    a=np.asarray(P).astype(float)/255
    t=np.asarray(B.crop((x0,y0,x1,y1)).convert("L")).astype(float)/255;t=np.clip((t-.38)/.5,0,1)
    n=nd.gaussian_filter(R.standard_normal((ph,pw)),2.2);n/=n.std();m=nd.gaussian_filter(R.standard_normal((ph,pw)),38);m/=m.std()
    peel=np.clip((n*.5+m*.8+(t-.45)*2.2-1.75)*4,0,1)[...,None]          # paint lost in patches
    peel[40:360]*=.25
    a=a*(.60+.48*t[...,None])*(1+.05*m[...,None]);a=a*(1-peel*.75)+np.array([.58,.57,.55])*(.7+.4*t[...,None])*peel*.75
    st=nd.gaussian_filter1d(R.standard_normal((ph,pw)),70,axis=0);st=nd.gaussian_filter1d(st,2,axis=1);st/=st.std();a*=1-.13*np.clip(st,0,2)[...,None]      # rain streaks
    return Image.fromarray((np.clip(a,0,1)*255).astype("uint8"))
P=panel();P.save("panel.png")
full=B.copy();full.paste(P,(x0,y0));e=np.asarray(full).astype(float)
yy,xx=np.mgrid[:full.height,:full.width]
# night: sky and surroundings sink, the board is lit from below by headlights
inside=np.zeros(e.shape[:2]);inside[148:1146,283:1642]=1;ins=nd.gaussian_filter(inside,3)
glow=np.exp(-(((xx-900)/950)**2+((yy-900)/760)**2));k=.12+.95*glow
warm=np.array([1.06,1.0,.86]);o=e*warm*(ins*k+(1-ins)*(.05+.33*glow*(yy>900)))[...,None]
im=Image.fromarray(np.clip(o,0,255).astype("uint8"));w,h=im.size;hh=int(w*9/16);im=im.crop((0,(h-hh)//2+20,w,(h-hh)//2+20+hh)).resize((W,H),Image.LANCZOS)
grade(im,"night",1.12,.75).save("g/bill.jpg",quality=91)
# blank, after it came down
o=np.asarray(B).astype(float)*(ins*k*.8+(1-ins)*(.05+.33*glow*(yy>900)))[...,None];im=Image.fromarray(np.clip(o,0,255).astype("uint8")).crop((0,(h-hh)//2+20,w,(h-hh)//2+20+hh)).resize((W,H),Image.LANCZOS)
grade(im,"night",1.0,.5).save("g/blank.jpg",quality=91)
# wide: the board standing by the mountain road
r=Image.open("../im/road1.jpg").convert("RGB");n=np.asarray(r).astype(float)*.42;s=.60
bd=full.crop((283,148,1642,1146));bw,bh=int(1359*s*.92),int(998*s*.92);bd=bd.resize((bw,bh),Image.LANCZOS)
X,Y=1060,300;c=Image.fromarray(np.clip(n,0,255).astype("uint8"));d=ImageDraw.Draw(c)
for px in(X+int(bw*.24),X+int(bw*.76)):d.rectangle((px-9,Y+bh-6,px+9,Y+bh+165),fill=(30,28,27));d.rectangle((px-9,Y+bh-6,px-4,Y+bh+165),fill=(62,58,54))
m=Image.new("L",(bw,bh),0);ImageDraw.Draw(m).rounded_rectangle((1,1,bw-2,bh-2),radius=26,fill=255);m=m.filter(ImageFilter.GaussianBlur(1))
q=np.asarray(bd).astype(float);qy,qx=np.mgrid[:bh,:bw];q*=(.34+.62*np.exp(-(((qx-bw*.35)/(bw*.8))**2+((qy-bh)/(bh*.95))**2)))[...,None];c.paste(Image.fromarray(np.clip(q,0,255).astype("uint8")),(X,Y),m)
# verge plants in front of the posts, headlight pool on road and grass
a=np.asarray(c).astype(float);src=np.asarray(r).astype(float);yy,xx=np.mgrid[:a.shape[0],:a.shape[1]]
mk=np.clip((yy-(Y+bh+70+12*np.sin(xx/17.)+9*np.sin(xx/6.3)))/16,0,1)[...,None];a=a*(1-mk)+src*.42*mk
pool=np.exp(-(((xx-1000)/760)**2+((yy-1080)/330)**2));a*=(.62+1.15*pool)[...,None]
a[Y:Y+bh,X:X+bw]*=1.12;im=Image.fromarray(np.clip(a,0,255).astype("uint8"));w,h=im.size;hh=int(w*9/16);im=im.crop((0,h-hh-40,w,h-40)).resize((W,H),Image.LANCZOS)
grade(im,"night",1.15,.6).save("g/billw.jpg",quality=91)
