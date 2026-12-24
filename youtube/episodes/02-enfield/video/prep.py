import numpy as np,os,sys
from PIL import Image
from scipy import ndimage as nd
from concurrent.futures import ProcessPoolExecutor
W,H=2112,1188
# name: src, cx, cy, crop-width-fraction, grade, exposure
A={
"hall":("hall2",.5,.70,1,"blue",1.25),"hallw":("hall2",.5,.70,1,"warm",1.7),"knob":("hall2",.62,.40,.62,"blue",1.2),
"win":("win1",.5,.45,1,"night",1.65),"bedrm":("room2",.5,.5,1,"night",.62),"bedrmw":("room2",.5,.5,1,"warm",.95),"dress":("room2",.27,.62,.55,"night",.68),"bed":("room2",.72,.45,.62,"night",.92),"bedw":("room2",.72,.45,.62,"warm",1.1),
"room1":("room1",.5,.5,1,"night",.5),"room1w":("room1",.5,.5,1,"warm",1.0),"room3":("room3",.5,.5,1,"night",.42),"room3b":("room3",.6,.55,.6,"blue",.5),
"type":("type2",.5,.45,.95,"warm",.95),"typec":("type2",.55,.42,.55,"warm",1.0),"proj":("proj1",.5,.45,.9,"warm",.55),"proj2":("proj2",.5,.42,1,"warm",.55),
"lon77":("lon1",.5,.5,1,"film",.85),"lonp":("lon2",.5,.55,.9,"film",.8),"green":("green1",.42,.55,.95,"dusk",.62),"greenb":("green2",.45,.45,.95,"film",.75),"greenn":("green4",.75,.45,.6,"night",.4),
"stair":("hall4",.55,.62,1,"night",.42),"wall":("wall1",.5,.5,1,"night",.42),"wallw":("wall1",.5,.5,1,"warm",.75),"wall2":("wall2",.5,.5,1,"warm",.7),
"night":("night1",.45,.62,.95,"night",1.05),"lonm":("lonm",.5,.5,1,"blue",1.15),"hall1":("hall1",.5,.42,1,"blue",.75),"hall3":("hall3",.5,.6,1,"blue",.75),
"pol":("pol3",.5,.5,1,"night",.62),"polc":("pol3",.62,.62,.6,"night",.62),"news":("news1",.55,.55,.85,"film",.7),"cam":("cam2",.6,.55,.95,"warm",.8),"camf":("cam1",.55,.5,.9,"blue",.55),
"marb":("marb1",.5,.5,1,"night",.7),"marb2":("marb2",.5,.5,1,"night",.7),"uher5":("uher5",.5,.55,1,"warm",.6),"uher2":("uher2",.45,.6,.85,"warm",.55),"uher2c":("uher2",.36,.66,.5,"warm",.7),
"radio":("radio1",.5,.24,.9,"warm",.75),"radioc":("radio1",.5,.22,.6,"warm",.85),"radio2":("radio2",.55,.62,.8,"warm",.6),"bed63":("chair1",.45,.66,1,"blue",.6),"tape":("tape1",.5,.35,1,"warm",.7),
"door":("door1",.52,.5,.95,"warm",.7),"cur":("cur1",.5,.5,1,"warm",.9),"alone":("emp1",.55,.62,1,"night",1.25),"alonew":("emp1",.55,.62,1,"warm",1.6),"moon":("moon2",.5,.5,1,"night",1.2)}
T={"blue":((.80,.95,1.22),.25),"night":((.72,.90,1.25),.40),"dusk":((.78,.86,1.15),.45),"warm":((1.16,.98,.74),.55),"film":((1.10,1.0,.84),.62)}
def one(k):
    s,cx,cy,f,g,e=A[k];im=Image.open(f"../ph/im/{s}.jpg").convert("RGB");w,h=im.size
    cw=min(w*f,h*16/9);ch=cw*9/16;x=np.clip(cx*w-cw/2,0,w-cw);y=np.clip(cy*h-ch/2,0,h-ch)
    im=im.crop((x,y,x+cw,y+ch)).resize((W,H),Image.LANCZOS);a=np.asarray(im).astype(np.float32)/255
    a=(a**2.2)*e**2.2;a=a/(1+a*.35);L=(a@np.array([.21,.72,.07],np.float32))[...,None]
    t,sat=T[g];a=L+(a-L)*sat;a=a*np.array(t,np.float32)
    b=nd.gaussian_filter(np.clip(a-.35,0,1)[::4,::4],(14,14,0));b=np.asarray([np.asarray(Image.fromarray(b[...,c].astype("f4")).resize((W,H),Image.BILINEAR)) for c in range(3)]).transpose(1,2,0)
    a=a+b*.7;a=np.clip(a,0,1)**(1/2.2);a=a+.10*(a*a*(3-2*a)-a)*3
    a=a+np.array((.006,.010,.022),np.float32) if g!="warm" else a+np.array((.016,.009,.002),np.float32)
    Image.fromarray((np.clip(a,0,1)*255).astype("uint8")).save(f"g/{k}.jpg",quality=90);return k
if __name__=="__main__":
    os.makedirs("g",exist_ok=True);ks=sys.argv[1:] or list(A)
    with ProcessPoolExecutor(4) as ex:list(ex.map(one,ks))
    m=Image.open("../ph/im/man1.jpg").convert("L");w,h=m.size;print(w,h)
    M=np.asarray(m.resize((w//2,h//2))).astype(float);M=nd.gaussian_filter(255-M,1.2);
    lab,n=nd.label(M>120);c=lab[int(M.shape[0]*.45),int(M.shape[1]*.42)];q=(lab==c);ys,xs=np.where(q);print(c,n,xs.min(),xs.max(),ys.min(),ys.max())
    al=np.where(nd.binary_dilation(q,iterations=2),M,0).clip(0,255);o=np.zeros(M.shape+(4,),"uint8");o[...,3]=al;Image.fromarray(o).crop((xs.min(),ys.min(),xs.max(),ys.max())).save("girl.png")
    r=Image.open("../ph/im/uher3.jpg").convert("RGB");print(r.size);r.save("g/rec_src.jpg",quality=92)
    S=Image.new("RGB",(6*316,((len(ks)+5)//6)*180))
    for i,k in enumerate(ks):S.paste(Image.open(f"g/{k}.jpg").resize((312,176)),(i%6*316,i//6*180))
    S.save("gs.png")
