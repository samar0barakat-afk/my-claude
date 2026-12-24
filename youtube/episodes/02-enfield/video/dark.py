# original dark ambience, synthesised here: breathing low bed + rare glassy bells. variant A (bells) / B (bed only, tenser)
import numpy as np,sys
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.ndimage import maximum_filter1d,gaussian_filter1d
SR=48000;V=sys.argv[1];T0,T1=float(sys.argv[2]),float(sys.argv[3]);N=int((T1-T0)*SR);t=np.arange(N)/SR+T0;r=np.random.default_rng(11 if V=="A" else 12)
flt=lambda x,f,b,o=2:sosfilt(butter(o,f,b,fs=SR,output="sos"),x)
def slow(p,lo,hi):  # smooth random movement so no tone ever stands still
    n=int((T1-T0)/p)+4;k=r.uniform(lo,hi,n);return gaussian_filter1d(np.interp((t-T0)/p,np.arange(n),k)[::480],int(p*40)).repeat(480)[:N]
bed=np.zeros((N,2))
for f,a in((36.7,.55),(55,.8),(73.4,.9),(110,.75),(146.8,.5),(155.6,.13 if V=="A" else .24),(220,.12)):
    for c in(0,1):
        for d in(-.35,.3):
            ph=2*np.pi*np.cumsum((f*(1+.0015*(slow(3.1,-1,1)))+d*f/110))/SR+r.uniform(0,6);bed[:,c]+=a*slow(4.3,.15,1)*(np.sin(ph)+.22*np.sin(2*ph)+.08*np.sin(3*ph))
for c in(0,1):bed[:,c]+=5*flt(r.normal(size=N),[70,260],"band")*slow(2.7,.1,.9)+1.6*flt(r.normal(size=N),[250,700],"band")*slow(3.7,0,.8)
bed=np.stack([flt(bed[:,c],32,"high") for c in(0,1)],1);bed/=bed.std()
ir=np.stack([flt(r.normal(size=5*SR)*np.exp(-np.arange(5*SR)/SR/1.3),[250,5000],"band") for _ in(0,1)],1);ir/=np.sqrt((ir**2).sum(0))
bell=np.zeros((N+8*SR,2));sw=np.ones(N)
import json
ev=json.load(open("dark_events.json"))
for tt,f,g in(ev["bells"] if V=="A" else []):
    if not T0<=tt<T1:continue
    q=np.arange(5*SR)/SR;x=sum(a*np.sin(2*np.pi*f*h*q)*np.exp(-q/d) for h,a,d in((1,1,1.5),(1.003,.35,1.9),(3.98,.16,.5),(9.2,.04,.12)))*np.minimum(q/.012,1);i=int((tt-T0)*SR);p=r.uniform(.3,.7)
    bell[i:i+len(x),0]+=x*g*(1-p);bell[i:i+len(x),1]+=x*g*p
bell=bell[:N];wet=np.stack([fftconvolve(bell[:,c],ir[:,c])[:N] for c in(0,1)],1);bell=.45*bell+.8*wet
v=np.load("../v2/v.npy")[int(T0*SR):int(T1*SR)].astype(float);sf=np.load("../v2/sfx_only.npy")[int(T0*SR):int(T1*SR)].astype(float)
# level: steady and low while she talks; no jumping up in short pauses
e=np.sqrt(np.maximum.reduceat(v**2,np.arange(0,N,480)));act=(e>.03).astype(float);h=gaussian_filter1d(maximum_filter1d(act,230),45);h=np.interp(np.arange(N),np.arange(len(h))*480,h)
g=10**((-26-8*h+(2 if V=="B" else 0))/20)
for a,b,k in ev["swell"]:g*=10**(k*np.clip(np.minimum((t-a)/max(b-a,.1),1),0,1)**2*(t<b+.02)/20)
cut=np.ones(N)
for a,b in ev["silence"]:cut*=1-np.clip((t-a+.25)/.25,0,1)*np.clip((b+1.2-t)/1.2,0,1)
bg=10**((-31-5*h)/20)
mu=(bed*g[:,None]+bell*bg[:,None]*2.4)*cut[:,None]
lim=.16;mu=.7*lim*np.tanh(mu/lim)  # .7 = 3 dB lower, as the owner asked
fd=np.clip(np.minimum((t-T0)/.8,(T1-t)/.8),0,1)[:,None]
import subprocess
o=mu*fd+sf+v[:,None]
subprocess.run(["ffmpeg","-v","error","-y","-f","f32le","-ar","48000","-ac","2","-i","-","-af","alimiter=limit=0.84:level=disabled",f"s{V}.wav"],input=o.astype("<f4").tobytes())
db=lambda x:round(20*np.log10(x.std()+1e-9),1);k=h>.95;m=mu.mean(1);print(V,"voice",db(v[k]),"music under speech",db(m[k]),"music in long gaps",db(m[h<.2]) if (h<.2).any() else None,"above 100Hz under speech",db(flt(m,100,"high")[k]))
