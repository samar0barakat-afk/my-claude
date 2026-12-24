import numpy as np,subprocess
from scipy.signal import butter,sosfilt,fftconvolve
SR=48000;D=396.2;N=int(D*SR);r=np.random.default_rng(7)
out=np.zeros((N,2))
def bp(x,a,b,o=2):return sosfilt(butter(o,[a,b],"band",fs=SR,output="sos"),x)
def lp(x,a,o=2):return sosfilt(butter(o,a,"low",fs=SR,output="sos"),x)
def env(n,a,d):t=np.arange(n)/SR;return np.minimum(t/a,1)*np.exp(-np.maximum(t-a,0)/d)
ir=np.stack([r.normal(size=int(1.6*SR))*np.exp(-np.arange(int(1.6*SR))/SR/.35) for _ in(0,1)],1);ir=np.stack([lp(ir[:,k],3500) for k in(0,1)],1);ir/=np.sqrt((ir**2).sum(0))
def put(x,t,db,pan=0,wet=.35):
    x=x/np.abs(x).max()*10**(db/20)
    y=np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)],1)*1.41
    w=np.stack([fftconvolve(y[:,k],ir[:,k]) for k in(0,1)],1);w[:len(y)]+=0
    i=int(t*SR);
    for z,g in((y,1),(w,wet)):
        z=z[:max(0,N-i)];out[i:i+len(z)]+=z*g
def knock(seed=0):
    n=int(.35*SR);t=np.arange(n)/SR;q=np.random.default_rng(seed)
    f=95+q.uniform(-8,8);return np.sin(2*np.pi*f*t)*np.exp(-t/.05)+.6*np.sin(2*np.pi*f*2.3*t)*np.exp(-t/.03)+.35*bp(q.normal(size=n),300,2200)*np.exp(-t/.012)
def boom():n=int(3*SR);t=np.arange(n)/SR;return np.sin(2*np.pi*(38*t+22*.18*(1-np.exp(-t/.18))))*env(n,.01,.7)+.05*lp(r.normal(size=n),200)*env(n,.01,.5)
def drag(d):
    n=int(d*SR);t=np.arange(n)/SR;x=bp(r.normal(size=n),180,1400);m=np.interp(t,np.arange(0,d+.1,.045),r.uniform(.15,1,len(np.arange(0,d+.1,.045))))
    return x*m*np.sin(np.pi*np.clip(t/d,0,1))**.5
def rise(d=1.6):n=int(d*SR);t=np.arange(n)/SR;return bp(r.normal(size=n),200,1800)*(t/d)**3
def click():n=int(.12*SR);t=np.arange(n)/SR;x=bp(r.normal(size=n),1500,9000);return x*(np.exp(-t/.004)+.7*np.where(t>.055,np.exp(-(t-.055)/.006),0))
def hiss(d,a=2500,b=9000):n=int(d*SR);t=np.arange(n)/SR;return bp(r.normal(size=n),a,b)*np.clip(np.minimum(t/.3,(d-t)/.5),0,1)
def creak(d=1.5):
    n=int(d*SR);t=np.arange(n)/SR;f=55+35*np.sin(np.pi*t/d)+8*np.sin(2*np.pi*3*t);p=np.cumsum(f)/SR
    return bp(np.where(p%1<.08,1.,0.)*r.uniform(.6,1,n),350,2600)*np.sin(np.pi*t/d)
put(boom(),.05,-20);put(boom(),8.95,-20)
for t in(26.45,51.5,102.4,149.6,169.0,201.6,257.3,357.6):put(rise(1.0),t-1.0,-33,wet=.5);put(boom(),t,-21)
put(creak(),26.6,-34,.3);put(drag(1.0),87.0,-28,.4);put(drag(1.7),89.0,-27,.4);put(drag(.9),94.5,-25,.2);put(drag(1.3),95.9,-24,-.2);put(drag(1.2),101.4,-28)
put(drag(1.6),18.95,-27,.1);put(drag(1.3),376.1,-27)
i=0
for t in(102.9,103.4,103.9,105.7,106.05,106.4,108.1,108.45,108.8,113.6,114.0,118.9,119.05,120.9,122.3,122.7,123.0):put(knock(i),t,-22 if t<109 else -26,r.uniform(-.7,.7));i+=1
put(drag(1.6),132.75,-23,-.1);put(boom(),134.4,-25);put(boom(),143.0,-24)
for t in(155.0,161.9):put(click(),t,-20)
put(click(),23.55,-22)
put(click(),201.9,-30);put(boom(),240.3,-22);put(boom(),193.0,-23);put(boom(),250.8,-25)
put(boom(),289.3,-26);put(knock(50),310.6,-22);put(knock(51),326.0,-22);put(boom(),356.0,-22);put(click(),394.95,-24);put(boom(),395.0,-24)
f=np.clip((D-np.arange(N)/SR)/.25,0,1);out*=f[:,None]
v=np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i","/home/user/my-claude/youtube/episodes/02-enfield/output/enfield-final.wav","-ac","1","-ar","48000","-f","f32le","-"],capture_output=True).stdout,"<f4")[:N].astype(float)
v=np.pad(v,(0,N-len(v)))
vb=np.sqrt(lp(v**2,3,1).clip(0));out*=(1-.35*np.clip(vb/.06,0,1))[:,None]
# music: follows the voice; quiet under speech, opens up in the gaps
mu=np.load("music.npy").astype(float)[:N]
act=np.clip(vb/.035,0,1);hold=np.maximum.reduceat(act,np.arange(0,N,480));from scipy.ndimage import maximum_filter1d,gaussian_filter1d
hold=gaussian_filter1d(maximum_filter1d(hold,45),14);hold=np.interp(np.arange(N),np.arange(len(hold))*480+240,hold)
UND,GAP=-28.5,-21.5
g=10**((GAP+(UND-GAP)*hold)/20);mu=mu*g[:,None]
c_=np.abs(mu).max(1);lim=10**(-13/20);k=np.minimum(1,lim/np.maximum(np.interp(np.arange(N),np.arange(0,N,480)+240,maximum_filter1d(np.maximum.reduceat(c_,np.arange(0,N,480)),5)),1e-9));mu*=k[:,None]
np.save("mus_lv.npy",mu.astype("f4"));np.save("v.npy",v.astype("f4"));out+=mu
m=out+v[:,None];p=np.abs(m).max();print("peak",20*np.log10(p),"sfx peak",20*np.log10(np.abs(out).max()))
subprocess.run(["ffmpeg","-v","error","-y","-f","f32le","-ar","48000","-ac","2","-i","-","-af","alimiter=limit=0.84:level=disabled","-c:a","pcm_s24le","mix.wav"],input=m.astype("<f4").tobytes())
