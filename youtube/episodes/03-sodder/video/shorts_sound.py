# sound of the three Shorts, cut from the finished episode mix. run from the build dir: shorts_sound.py OUTDIR
# voice: the approved recording, untouched, cut only where she is silent. bed (music + effects) = mix - voice, so it can cross-fade under a join.
import numpy as np,json,sys,subprocess,os
SR=48000;OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True)
P=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"shorts.json")));IDX=json.load(open("idx.json"))
rd=lambda f:np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",f,"-ac","2","-ar","48000","-f","f32le","-"],capture_output=True).stdout,"<f4").reshape(-1,2).astype(float)
mix=rd("sA.wav");N=len(mix);fit=lambda x:np.pad(x,(0,max(0,N-len(x))))[:N]
v=fit(np.load("v.npy").astype(float));sf=np.load("sfx_only.npy").astype(float)[:N]
a,b=int(10*SR),int(14*SR);c=[(float((mix[a+k:b+k].mean(1)*v[a:b]).sum()),k) for k in range(-600,601)];lag=max(c)[1]
v=np.roll(v,lag);sf=np.roll(sf,lag,0);mus=mix-sf-v[:,None]
db=lambda x:round(20*np.log10(np.sqrt((x**2).mean())+1e-9),1)
print("lag samples",lag,"| voice",db(v[a:b]),"music",db(mus[a:b]))
XF=.45                                           # half length of the bed cross-fade at a join, seconds
for s in P:
    C=s["cuts"];L=round(sum(y-x for x,y in C)*25)/25;n=int(L*SR);o=np.zeros((n,2));vo=np.zeros(n);at=0.
    last=[e for q,e in IDX if q<C[-1][1]][-1]      # end of the last spoken word
    for j,(x,y) in enumerate(C):
        i0,i1,p=int(x*SR),int(y*SR),int(at*SR);q=v[i0:i1].copy();m=int(.006*SR);q[:m]*=np.linspace(0,1,m);q[-m:]*=np.linspace(1,0,m);q=q[:n-p];vo[p:p+len(q)]+=q
        h=int(XF*SR);l,r=(h if j else 0),(h if j<len(C)-1 else 0);A,B=i0-l,i1+r;t=np.arange(A,B)/SR
        w=np.ones(B-A)
        if l:w[:2*l]=np.sin(np.linspace(0,np.pi/2,2*l))
        else:w[:int(.03*SR)]=np.linspace(0,1,int(.03*SR))
        if r:w[-2*r:]=np.cos(np.linspace(0,np.pi/2,2*r))
        sx=sf[A:B].copy()
        if not r:                                # no effect after the last word; the music alone fades out
            sx*=np.clip((last-t)/.5,0,1)[:,None];w*=np.clip((y-t)/min(.3,y-last+.02),0,1)
        g=(mus[A:B]+sx)*w[:,None];p0=p-l;k0=max(0,-p0);g=g[k0:];p0+=k0;g=g[:n-p0];o[p0:p0+len(g)]+=g;at+=y-x
    o+=vo[:,None];f=f"{OUT}/{s['id']}.wav"
    subprocess.run(["ffmpeg","-v","error","-y","-f","f32le","-ar","48000","-ac","2","-i","-","-c:a","pcm_s24le",f],input=o.astype("<f4").tobytes())
    print(s["id"],"length",round(L,2),"peak dB",round(20*np.log10(np.abs(o).max()),1),"last word ends",round(at-(C[-1][1]-last),2))
