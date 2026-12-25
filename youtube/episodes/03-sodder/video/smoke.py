# seamless smoke/fog texture (fractal noise) and a soft snow flake
import numpy as np
from PIL import Image
r=np.random.default_rng(9);H,W=1200,2000
fy=np.fft.fftfreq(H)[:,None]*H;fx=np.fft.fftfreq(W)[None]*W;f=np.hypot(fy*1.15,fx)+1e-6
def n(p,lo):s=np.fft.ifft2(np.fft.fft2(r.standard_normal((H,W)))*np.where(f<lo,0,f**-p)).real;return s/s.std()
yy,xx=np.mgrid[:H,:W];a=n(1.75,2);b=n(1.75,2);u=(xx+b*70).astype(int)%W;v=(yy+a*70).astype(int)%H
s=n(1.55,2)[v,u];s=np.clip((s+.35)/2.6,0,1)**1.3
o=np.zeros((H,W,4),"uint8");o[...,:3]=255;o[...,3]=s*255;Image.fromarray(o).save("smoke.png")
