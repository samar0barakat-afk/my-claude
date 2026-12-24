import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
im=Image.open("../ph/im/chair5.jpg").convert("RGB");a=np.asarray(im).astype(float);H,W=a.shape[:2];s=W/600
hsv=np.asarray(im.convert("HSV")).astype(float);L=a@[.3,.59,.11];S=hsv[...,1]
yy,xx=np.mgrid[:H,:W];wall=(yy<668*s)
m1=((L<108)|(S>112))&wall&(xx<530*s)&(yy>150*s)
P=Image.new("L",(W,H));d=ImageDraw.Draw(P)
for p in ([(77,655),(107,655),(108,700),(112,712),(113,748),(105,762),(108,772),(100,781),(88,781),(83,770),(87,762),(77,748),(77,712),(84,700)],
 [(184,650),(226,650),(219,680),(221,730),(214,790),(228,806),(231,850),(219,866),(223,880),(212,890),(200,890),(192,878),(197,866),(186,850),(187,806),(198,790),(190,730),(191,680)],
 [(412,650),(446,650),(452,705),(467,804),(442,808),(430,750),(420,700)],[(297,650),(327,650),(334,727),(313,732)],
 [(108,721),(314,685),(315,702),(108,741)],[(228,817),(434,752),(438,773),(228,843)]):d.polygon([(x*s,y*s) for x,y in p],fill=255)
q=np.asarray(P)>0;q=nd.binary_dilation(q,iterations=5)
rb=a[...,0]-a[...,2]
leg=q&(yy>=640*s)&~((yy>664*s)&(yy<704*s)&(L>62))&((L<82)|((rb>45)&(L<115)))
m=m1|leg;m=nd.binary_closing(m,iterations=3);m=nd.binary_opening(m,iterations=2)
l,n=nd.label(m);sz=nd.sum(m,l,range(1,n+1));m=np.isin(l,1+np.where(sz>3000)[0])
h,n=nd.label(~m);sz=nd.sum(~m,h,range(1,n+1));m|=np.isin(h,1+np.where(sz<2500)[0])
A=nd.gaussian_filter(m.astype(float),2.2);A=np.clip((A-.45)/.4,0,1)
o=np.dstack([a,A*255]).astype("uint8");o=o[int(155*s):int(900*s),int(45*s):int(535*s)]
o=Image.fromarray(o,"RGBA");o=o.resize((o.width*900//o.height,900),Image.LANCZOS);o.save("chair.png");print(o.size)
g=Image.new("RGB",(o.width*2,900),(30,60,90));g.paste((190,190,190),(o.width,0,o.width*2,900));g.paste(o,(0,0),o);g.paste(o,(o.width,0),o);g.save("cc.png")
