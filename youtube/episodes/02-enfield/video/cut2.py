import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
def big(m):
    l,n=nd.label(m);s=nd.sum(m,l,range(1,n+1));return nd.binary_fill_holes(l==1+int(np.argmax(s)))
def save(a,n,h):
    ys,xs=np.where(a>.02);a=a[ys.min():ys.max()+1,xs.min():xs.max()+1];o=np.zeros(a.shape+(4,),"uint8");o[...,3]=(a.clip(0,1)*255);i=Image.fromarray(o);i=i.resize((int(i.width*h/i.height),h),Image.LANCZOS);i.save(n);print(n,i.size)
# braids girl (from behind)
a=np.asarray(Image.open("../ph/im/j1.jpg").convert("RGB")).astype(float);a=nd.gaussian_filter(a,(2.2,2.2,0));H,W=a.shape[:2];mx=a.max(2)
yy,xx=np.mgrid[:H,:W];s=W/615
m=(mx<62)&(xx<350*s)&(xx>4*s)&(yy<440*s)
m=big(nd.binary_opening(m,iterations=3))
gap=np.zeros_like(m)
for q in(Image.new("L",(W,H)),):
    d=ImageDraw.Draw(q)
    for p in([(110,232),(124,228),(126,262),(118,288),(112,298),(106,268)],[(246,236),(260,232),(264,270),(264,312),(250,316),(238,308),(224,290),(228,262)]):d.polygon([(x*s,y*s) for x,y in p],fill=255)
    gap=nd.gaussian_filter(np.asarray(q).astype(float),4)>128
m&=~gap
sh=np.interp(xx/s,[0,262,275,300,322,338,352,365],[0,0,322,338,362,395,432,470]);m&=~((yy/s<sh)&(xx/s>286))
A=nd.gaussian_filter(m.astype(float),2.5);A=((A-.35)/.3).clip(0,1);A=A[int(20*s):int(436*s),int(5*s):int(352*s)];save(A,"braids.png",1100)
# man with hat (shadow)
a=np.asarray(Image.open("../ph/im/k1.jpg").convert("L")).astype(float);a=nd.gaussian_filter(a,5);m=big(nd.binary_closing(nd.binary_opening(a<112,iterations=6),iterations=14));m=nd.binary_opening(m,iterations=14);A=nd.gaussian_filter(m.astype(float),7);save(A,"man.png",1100)
# floating girl shadow traced from the real shadow in h1
k=2;i=Image.new("L",(1700,1900))
def cat(p,n=8):
    o=[];N=len(p)
    for j in range(N):
        a,b,c,d=[np.array(p[(j+q)%N],float) for q in(-1,0,1,2)]
        for t in np.arange(n)/n:o.append(tuple(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)*k))
    return o
for p in([(455,82),(425,90),(405,115),(392,150),(368,182),(330,205),(290,232),(284,248),(325,240),(300,262),(345,250),(330,285),(375,262),(368,320),(405,300),(420,250),(500,235),(545,250),(535,205),(514,180),(513,130),(498,98)],
 [(415,205),(345,238),(285,260),(250,262),(200,250),(155,228),(122,210),(112,216),(136,234),(100,240),(80,250),(96,265),(142,262),(190,285),(250,301),(310,296),(400,300),(412,360),(416,430),(418,500),(424,570),(438,628),(500,640),(560,628),(620,612),(690,590),(712,574),(700,530),(676,470),(640,420),(600,370),(566,300),(560,264),(592,262),(616,262),(637,252),(643,240),(626,226),(600,222),(555,222),(530,205),(470,215)],
 [(470,600),(502,660),(497,740),(490,820),(493,845),(512,862),(530,856),(528,810),(540,720),(554,650),(560,600)],
 [(610,580),(565,612),(556,622),(578,640),(582,672),(592,694),(604,698),(606,672),(600,640),(650,618),(696,590),(690,560)]):ImageDraw.Draw(i).polygon(cat(p),fill=255)
save(np.asarray(i.filter(ImageFilter.GaussianBlur(5))).astype(float)/255,"float.png",1100)
S=Image.new("RGB",(1900,900),(190,170,140));x=0
for n in("braids","man","float"):
    i=Image.open(n+".png");i.thumbnail((620,880));S.paste(i,(x,0),i);x+=640
S.save("cc2.png")
