# grade every photo dark, like episode 2. run from the build dir (needs ../im/*.jpg, faces from faces.py) -> g/*.jpg
import numpy as np,os,sys,json
from PIL import Image,ImageDraw,ImageFont
from scipy import ndimage as nd
from concurrent.futures import ProcessPoolExecutor
W,H=2112,1188
# name: src, cx, cy, crop-width-fraction, grade, exposure
A={
"road":("road1",.5,.55,1,"night",.62),"roadw":("road1",.5,.55,1,"film",.8),"roads":("roadsnow",.5,.6,1,"night",.42),"mist":("mist",.5,.5,1,"dusk",.6),"gorge":("gorge2",.55,.55,1,"blue",.7),
"fay":("fay",.5,.55,1,"film",.62),"fayn":("fay",.5,.55,.9,"night",.38),"fay2":("fay2",.5,.5,1,"dusk",.5),"alt":("altamont",.45,.5,1,"film",.55),"altn":("altamont",.45,.45,.75,"night",.45),
"farm":("farmwv",.5,.5,1,"film",.62),"farmn":("farmwv",.5,.45,.92,"night",.36),"farm2":("farmwv2",.5,.5,1,"dusk",.6),"xh":("xmashouse",.5,.50,.94,"warm",1.0),"xhc":("xmashouse",.5,.62,.60,"warm",1.1),"xhn":("xmashouse",.5,.50,.94,"night",.75),
"dark":("darkhill",.5,.55,1,"night",1.15),"snowh":("snowhouse",.55,.45,1,"night",.62),"sroof":("snowdark",.5,.6,1,"night",.95),"snowq":("snowq",.6,.55,1,"night",1.0),"sroad":("snowroad",.5,.70,1,"night",1.0),"sroad2":("snowroad2",.5,.60,1,"night",.8),
"f1":("fire1",.42,.50,1,"warm",1.25),"f2":("fire2",.42,.52,1,"warm",1.15),"f3":("fire3",.21,.33,.42,"warm",.85),"f5":("fire5",.45,.5,1,"warm",.62),
"b1":("bald1",.5,.5,1,"dusk",.6),"b2":("bald2",.5,.5,1,"dusk",.6),"fd2":("fdam2",.5,.5,1,"dusk",.55),"fd3":("fdam3",.5,.5,1,"night",.5),"ash1":("ash1",.5,.5,1,"night",.6),
"pole1":("pole1",.5,.4,1,"night",.5),"pole2":("pole2",.5,.4,1,"night",.6),"sb1":("sb1",.5,.45,1,"film",.75),"sb3":("sb3",.5,.5,1,"warm",.6),"phone":("phone",.55,.55,.9,"warm",.7),"phonec":("phone",.55,.62,.6,"night",.85),"ph1":("ph1",.5,.30,1,"warm",.75),
"clk1230":("clk1230",.5,.42,.92,"warm",.6),"clk100":("clk100",.5,.42,.92,"warm",.6),"clk130":("clk130",.5,.42,.92,"warm",.6),"ladw":("ladw",.5,.4,1,"night",.5),"bw3":("bw3",.5,.5,1,"night",.5),
"env2":("env2",.5,.5,1,"warm",.75),"toy":("toy1",.5,.5,1,"warm",.75),"smi1":("smi1",.5,.4,1,"dusk",.6),"smi2":("smi2",.5,.5,1,"night",.5),"vert":("vert",.5,.5,1,"night",.6),
"xtree":("xtree",.5,.4,1,"film",.75),"xroom":("xroom",.5,.5,1,"warm",.75),"bedk":("bedk",.5,.5,1,"night",.9),"bedw":("bedw",.5,.4,1,"night",.7),"sar":("sar2",.5,.5,1,"film",.75),"ell":("ellis3",.5,.5,1,"film",.75),
"hall":("hall2",.5,.70,1,"blue",1.25),"hallw":("hall2",.5,.70,1,"warm",1.7),"knob":("hall2",.62,.40,.62,"blue",1.2),"knobw":("hall2",.62,.40,.62,"warm",1.4),"type":("type2",.5,.45,.95,"warm",.9),"typec":("type2",.55,.42,.55,"warm",.95),"manhat":("manhat",.5,.5,1,"night",.8),
"cur":("cur1",.5,.5,1,"warm",.9),"curn":("cur1",.5,.5,1,"night",.5),"walk":("walk",.5,.5,1,"night",1.0),"stair":("stair",.55,.62,1,"night",.9),"stairw":("stair",.55,.62,1,"warm",1.0),"win1":("win1",.5,.45,1,"night",1.5),
"book2":("burn1",.5,.5,1,"warm",.7),"scotts":("scotts",.5,.5,1,"film",.7),"hollow":("hollow",.5,.5,1,"night",.55),"truck":("truck",.5,.5,1,"night",.8),"barrel":("barrel",.6,.6,.8,"night",.55),
"fuse1":("fuse1",.5,.5,1,"warm",.8),"fuse3":("fuse3",.5,.4,1,"night",.9),"fuse2":("fuse2",.5,.5,1,"warm",.6),"muss":("muss",.5,.45,.95,"film",.62),"gren":("gren",.5,.5,1,"night",.55),"news":("news1",.55,.55,.85,"film",.7),"coin":("coin",.5,.5,1,"warm",.6),"light":("light",.5,.5,1,"warm",.7)}
T={"blue":((.80,.95,1.22),.25),"night":((.72,.90,1.25),.40),"dusk":((.78,.86,1.15),.45),"warm":((1.16,.98,.74),.55),"film":((1.10,1.0,.84),.42)}
def grade(im,g,e,sat=None):
    a=np.asarray(im).astype(np.float32)/255
    a=(a**2.2)*e**2.2;a=a/(1+a*.35);L=(a@np.array([.21,.72,.07],np.float32))[...,None]
    t,s=T[g];s=sat or s;a=L+(a-L)*s;a=a*np.array(t,np.float32)
    b=nd.gaussian_filter(np.clip(a-.35,0,1)[::4,::4],(14,14,0));b=np.asarray([np.asarray(Image.fromarray(b[...,c].astype("f4")).resize((im.width,im.height),Image.BILINEAR)) for c in range(3)]).transpose(1,2,0)
    a=a+b*.7;a=np.clip(a,0,1)**(1/2.2);a=a+.10*(a*a*(3-2*a)-a)*3
    a=a+(np.array((.016,.009,.002),np.float32) if g=="warm" else np.array((.006,.010,.022),np.float32))
    return Image.fromarray((np.clip(a,0,1)*255).astype("uint8"))
def one(k):
    s,cx,cy,f,g,e=A[k]
    if not os.path.exists(f"../im/{s}.jpg"):return k+" MISSING"
    im=Image.open(f"../im/{s}.jpg").convert("RGB");w,h=im.size
    cw=min(w*f,h*16/9);ch=cw*9/16;x=np.clip(cx*w-cw/2,0,w-cw);y=np.clip(cy*h-ch/2,0,h-ch)
    im=im.crop((int(x),int(y),int(x+cw),int(y+ch))).resize((W,H),Image.LANCZOS)
    if k=="sroad":  # blank the destination sign of the bus
        a=np.asarray(im).astype(float);yy,xx=np.mgrid[:H,:W];m=np.exp(-(np.maximum(np.abs(xx-SG[0])/SG[2],np.abs(yy-SG[1])/SG[3])**8))[...,None];im=Image.fromarray((a*(1-m)+np.array([20,20,22])*m).astype("uint8"))
    grade(im,g,e,.8 if s in("fire1","fire2","fire3","fire5","xmashouse") and g=="warm" else None).save(f"g/{k}.jpg",quality=90)
SG=(902,487,112,34)
if __name__=="__main__":
    os.makedirs("g",exist_ok=True);ks=[k for k in sys.argv[1:] if k in A] or [k for k in A if not os.path.exists(f"g/{k}.jpg")]
    with ProcessPoolExecutor(3) as ex:print([x for x in ex.map(one,ks) if x])
    ks=[k for k in ks if os.path.exists(f"g/{k}.jpg")]
    S=Image.new("RGB",(6*316,((len(ks)+5)//6)*192));d=ImageDraw.Draw(S)
    for i,k in enumerate(ks):S.paste(Image.open(f"g/{k}.jpg").resize((312,176)),(i%6*316,i//6*192+12));d.text((i%6*316+3,i//6*192),k,fill="#ff0")
    S.save("gs.png")
