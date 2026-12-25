# the clock photo shows 4:42: lift its hands off the dial and draw them at the hour of the story
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
B=np.asarray(Image.open("../im/clock1.jpg").convert("RGB")).astype(float);H,W=B.shape[:2];cx,cy=1004,409
yy,xx=np.mgrid[:H,:W];r=np.hypot(xx-cx,yy-cy);th=np.degrees(np.arctan2(xx-cx,-(yy-cy)))%360
def near(a,b):return np.abs((a-b+180)%360-180)
def mask(a,L,w):return (near(th,a)<90)&(r<L)&(np.abs(r*np.sin(np.radians(th-a)))<w)
m=mask(139.5,148,40)|mask(138,170,9)|mask(251,150,20)|mask(251,238,8)|(mask(250.5,200,15)&(r>170))|(r<26)
m=nd.binary_dilation(m,iterations=2);out=B.copy()
# polar fill: walk round the dial at each radius and bridge the hidden arc
n=1440;R=np.arange(0,240);A=np.arange(n)*360/n;P=[(cy-R[:,None]*np.cos(np.radians(A)),cx+R[:,None]*np.sin(np.radians(A)))][0]
pm=nd.map_coordinates(m.astype(float),P,order=1)>.05;pol=np.stack([nd.map_coordinates(B[...,c],P,order=1) for c in range(3)],2)
for i in range(len(R)):
    k=~pm[i]
    if k.sum()<60:continue
    x=np.arange(n)[k]
    for c in range(3):
        v=nd.median_filter(pol[i,:,c],1)
        pol[i,~k,c]=np.interp(np.arange(n)[~k],np.r_[x-n,x,x+n],np.tile(v[k],3))
good=np.where((~pm).sum(1)>=60)[0][0];pol[:good]=pol[good].mean(0)
pol+=np.random.default_rng(1).normal(0,2.2,pol.shape)*pm[...,None];pol[pm]=nd.gaussian_filter(pol,(1.2,2.5,0))[pm]
ri=np.clip(r,0,238);ti=(th/360*n);f=np.stack([nd.map_coordinates(pol[...,c],(ri,ti),order=1,mode="grid-wrap") for c in range(3)],2)
w=nd.gaussian_filter(m.astype(float),1.5)[...,None];out=out*(1-w)+f*w
# the right winding hole went with the old hour hand: mirror the left one back in
hx,hy,hr=918,506,24;yy2,xx2=np.mgrid[-34:35,-34:35];k=np.clip((hr+6-np.hypot(xx2,yy2))/6,0,1)[...,None]
L_=B[hy-34:hy+35,hx-34:hx+35][:,::-1];X_=2*cx-hx;S_=out[hy-34:hy+35,X_-34:X_+35];out[hy-34:hy+35,X_-34:X_+35]=S_*(1-k)+L_*k
def hands(hh,mm):
    S=4;L=Image.new("L",(W,H));q=Image.new("L",(600*S//2*2,600*S//2*2));d=ImageDraw.Draw(q);o=q.width/2
    def hand(a,ln,w,sp):
        a=np.radians(a);u=np.array([np.sin(a),-np.cos(a)]);v=np.array([-u[1],u[0]]);g=lambda t,s:tuple(o+(u*t+v*s)*S)
        d.polygon([g(-24,-w*.6),g(0,-w),g(ln*.66,-w*.55),g(ln*.72,-sp),g(ln*.80,-sp*.9),g(ln,0),g(ln*.80,sp*.9),g(ln*.72,sp),g(ln*.66,w*.55),g(0,w),g(-24,w*.6)],fill=255)
    hand((hh%12+mm/60)*30,142,6.5,15);hand(mm*6,212,4.6,9);d.ellipse((o-13*S,o-13*S,o+13*S,o+13*S),fill=255)
    q=q.resize((600,600),Image.LANCZOS);L.paste(q,(cx-300,cy-300));k=np.asarray(L).astype(float)/255
    sh=nd.gaussian_filter(np.roll(k,(9,7),(0,1)),5);a=out*(1-.42*sh[...,None]);a=a*(1-k[...,None])+np.array([30,22,16])*k[...,None];return Image.fromarray(a.clip(0,255).astype("uint8"))
for n_,h_,m_ in(("clk1230",12,30),("clk100",1,0),("clk130",1,30)):hands(h_,m_).save(f"../im/{n_}.jpg",quality=95)
