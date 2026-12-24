# original score, synthesised here (no samples, no AI)
import numpy as np,json,sys
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=48000;D=396.2;N=int(D*SR);r=np.random.default_rng(3)
B={k:np.zeros((N+SR*8,2)) for k in("piano","box","str","pulse")}
def flt(x,f,t,o=2):return sosfilt(butter(o,f,t,fs=SR,output="sos"),x)
hz=lambda m:440*2**((m-69)/12)
NT={n:i for i,n in enumerate(["C","C#","D","Eb","E","F","F#","G","G#","A","Bb","B"])}
def m(s):return NT[s[:-1]]+12*(int(s[-1])+1)
def add(b,x,t,g,pan):
    i=int(t*SR);j=min(i+len(x),len(B[b]))
    if i<0 or i>=j:return
    a=(pan+1)*np.pi/4;B[b][i:j,0]+=x[:j-i]*g*np.cos(a)*1.41;B[b][i:j,1]+=x[:j-i]*g*np.sin(a)*1.41
C={}
def piano(n,t,v=1.,b="piano",pan=None,L=5.5):
    k=("p",n,round(v,1))
    if k not in C:
        f=hz(n);q=np.arange(int(L*SR))/SR;x=np.zeros_like(q)
        for h in range(1,13):
            fh=f*h*np.sqrt(1+.0004*h*h)
            if fh>7000:break
            a=h**-1.5*np.exp(-(h-1)*(1.05-v)*.45);d=(2.6*(220/f)**.45)/(1+.35*(h-1))
            for dt in(-.18,.21):x+=a*np.sin(2*np.pi*(fh+dt*h**.3)*q+r.uniform(0,6.28))*(.75*np.exp(-q/d*2.2)+.25*np.exp(-q/d*.6))
        at=np.minimum(q/.006,1);x*=at;th=flt(r.normal(size=int(.06*SR)),[150,1400],"band")*np.exp(-np.arange(int(.06*SR))/SR/.012);x[:len(th)]+=th*.10*np.abs(x).max()
        x*=np.minimum((L-q)/.6,1).clip(0,1);C[k]=x/np.abs(x).max()
    add(b,C[k],t+r.uniform(-.012,.012),v*.5,(n-66)/45 if pan is None else pan)
def box(n,t,v=1.):
    k=("b",n)
    if k not in C:
        f=hz(n);q=np.arange(int(3.2*SR))/SR;x=sum(a*np.sin(2*np.pi*f*h*q)*np.exp(-q/d) for h,a,d in((1,1,.95),(2.02,.22,.5),(3.9,.3,.22),(6.6,.13,.09)))
        C[k]=x*np.minimum(q/.002,1)/1.5
    f2=1+r.uniform(-.0025,.0025);x=C[k];x=np.interp(np.arange(0,len(x)-1,f2),np.arange(len(x)),x);add("box",x,t+r.uniform(-.02,.02),v*.34,r.uniform(-.5,.5))
def strings(ns,t,d,v=1.,at=2.2,rl=2.6,cut=1500,trem=0):
    q=np.arange(int((d+rl)*SR))/SR;e=np.minimum(q/at,1)**1.5*np.clip((d+rl-q)/rl,0,1)**1.5
    for n in ns:
        for c,p in((-7,-.7),(-2,.25),(3,-.2),(8,.7)):
            f=hz(n+c/100);vb=1+.0028*np.sin(2*np.pi*r.uniform(4.3,5.4)*q+r.uniform(0,6))*np.minimum(q/1.5,1);ph=2*np.pi*np.cumsum(f*vb)/SR+r.uniform(0,6);x=np.zeros_like(q)
            for h in range(1,15):
                if f*h>5000:break
                x+=np.sin(ph*h)/h*np.exp(-f*h/cut)*(1+.25*np.sin(2*np.pi*r.uniform(.1,.3)*q+h))
            if trem:x*=.55+.45*np.sin(2*np.pi*trem*q+r.uniform(0,.8))
            add("str",flt(x,170,"high")*e,t,v*.07,p)
def pulse(t,v=1.):  # soft heart beat: short, dies at once
    for o,g in((0,1),(.27,.65)):
        q=np.arange(int(.4*SR))/SR;x=np.sin(2*np.pi*(58*q+9*(1-np.exp(-q/.03))*.06*10/2))*np.exp(-q/.085)*np.minimum(q/.006,1);x+=.12*flt(r.normal(size=len(q)),[120,500],"band")*np.exp(-q/.03);add("pulse",x,t+o,v*g*.6,0)
def pizz(n,t,v=1.):
    k=("z",n)
    if k not in C:
        f=hz(n);q=np.arange(int(1.1*SR))/SR;C[k]=sum(np.sin(2*np.pi*f*h*q)/h**1.3*np.exp(-q*(5+2.2*h)) for h in range(1,9))*np.minimum(q/.003,1)
    add("piano",C[k],t,v*.32,r.uniform(-.4,.4))
CH={"Dm":["D3","A3","D4","F4"],"Bb":["Bb2","F3","Bb3","D4"],"Gm":["G2","D3","Bb3","D4"],"A":["A2","E3","A3","C#4"],"F":["F3","A3","C4","F4"],"Em-":["E3","Bb3","D4","G4"],"Dm9":["D3","A3","E4","F4"],"C":["C3","G3","C4","E4"],"Am":["A2","E3","A3","C4"]}
TH=[("A4",0),("D5",1),("E5",1.5),("F5",2),("E5",3),("D5",3.5),("C#5",4),("A4",5),("Bb4",6),("D5",7),("A4",8)]  # episode motif
def theme(t,bt,fn,tr=0,v=1.):
    for n,b in TH:fn(m(n)+tr,t+b*bt,v)
def arps(t0,t1,seq,bar,v=.55,pat=(0,1,2,3,2,1)):
    t=t0;i=0
    while t<t1-.5:
        c=[m(x) for x in CH[seq[i%len(seq)]]];st=bar/len(pat)
        for j,p in enumerate(pat):
            if t+j*st<t1-.2:piano(c[p]+(12 if p>0 else 0),t+j*st,v*(1. if j==0 else .72)*r.uniform(.88,1.08))
        t+=bar;i+=1
def pads(t0,t1,seq,bar,v=1.,**k):
    t=t0;i=0
    while t<t1-1:
        d=min(bar,t1-t);strings([m(x)+12*(x[-1]=="2") for x in CH[seq[i%len(seq)]]],t,d,v,**k);t+=bar;i+=1
def beats(t0,t1,p,v=1.):
    for t in np.arange(t0,t1,p):pulse(t,v)
# 0:00 hook
piano(m("D3"),.2,.9);piano(m("A4"),.9,.5);theme(1.8,1.15,lambda n,t,v:box(n+12,t,v*.8))
pads(4,22,["Dm","Em-"],7,.8);piano(m("D3"),9,.8);piano(m("F4"),9.6,.45)
for t,n in((13.2,"D4"),(14.9,"C#4"),(17,"D4"),(18.9,"G#3"),(20.9,"Eb4")):piano(m(n),t,.55)
strings([m("D4"),m("Eb4"),m("A4")],18.4,4.6,.8,at=3.5,rl=.5,cut=2600,trem=7)
# title
piano(m("D2"),26.4,.9);piano(m("D3"),26.4,1.);theme(26.9,.62,lambda n,t,v:piano(n+12,t,.62));pads(26.4,46,["Dm","Bb","Gm","A"],5,1.05);theme(37,1.0,lambda n,t,v:box(n+12,t,.6))
piano(m("A4"),46.4,.5);piano(m("C#5"),48.9,.5)
# first nights
arps(51.8,72.5,["Dm","Bb","F","C","Dm","Gm","A"],3.4,.55);pads(51.8,72,["Dm","Bb","F","C"],6.8,.55)
pads(73.2,84,["Dm9","Em-"],5.4,.7);piano(m("F5"),73.6,.4);piano(m("E5"),75.2,.4);strings([m("E4"),m("F4"),m("Bb4")],76.6,3.2,.95,at=1.2,rl=1,cut=2600,trem=8)
piano(m("D3"),84.4,.6);beats(85,102,1.7,.8);pads(87,101.5,["Dm","Em-"],5,.7,cut=1900);strings([m("A4"),m("Bb4")],97.2,4.6,.9,at=3.5,rl=.25,cut=3000,trem=8)
# knocking: only thin strings, the knocks lead
pads(103,109,["Em-"],6,.6);beats(109,117,.92,.95);arps(109,117,["Dm","Em-"],1.84,.5,(0,2,1,3));pads(109,122,["Dm","Bb","Em-"],4.3,.75)
pads(123.5,132,["Gm","Dm"],4.2,.75);arps(124,131,["Gm","Dm"],4.2,.42)
strings([m("D4"),m("G#4")],131,2.7,.8,at=2.4,rl=.15,cut=2800,trem=7)
beats(137,143,1.5,.7);pads(137,149,["Dm9","Bb","Em-"],4,.65);theme(146.2,.36,lambda n,t,v:box(n+12,t,.5))
# photo
arps(149.8,161.4,["Dm","Gm","Bb","A"],2.5,.5,(0,2,1,3));pads(149.8,161,["Dm","Gm","Bb","A"],2.9,.6,at=1);strings([m("D4"),m("A4"),m("E5")],162,6,.95,at=1.8,cut=2400);box(m("A5"),163,.6);box(m("F5"),164.6,.6);box(m("E5"),166.4,.6)
# Maurice
arps(169.4,181,["F","C","Dm","Bb"],3.2,.5);pads(169.4,181,["F","C","Dm","Bb"],3.2,.45)
theme(181.7,1.05,lambda n,t,v:piano(n,t,.6));pads(181.7,191,["Dm","Bb","Gm"],3.4,.8)
piano(m("D3"),193.1,.95);piano(m("A3"),193.1,.6);piano(m("F4"),193.2,.6);piano(m("D5"),194.1,.45);pads(193.1,201,["Dm","Bb"],4,.7);piano(m("A4"),197,.42);piano(m("Bb4"),199,.42)
# the voice: sparse and wrong notes
piano(m("D3"),201.8,.7);pads(203,213,["Em-","Dm9"],5,.7,cut=1800);theme(204,1.25,lambda n,t,v:box(n+11,t,.42))
strings([m("Eb4"),m("A4"),m("D5")],210.5,3.2,.85,at=2.6,rl=.2,cut=2800,trem=7)
pads(215,226,["Dm","Em-"],5.4,.8);piano(m("D3"),218.8,.55);piano(m("C#4"),220,.5);piano(m("C4"),221.8,.5);piano(m("G#3"),223,.6)
beats(226.5,235,1.45,.8);pads(226.5,235,["Gm","A"],4.2,.75);arps(235.9,239.3,["Dm"],3,.4)
# "da abouya" lands on silence, then the chord
for n in("D2","D3","A3","F4"):piano(m(n),240.95,.95)
pads(241,257,["Dm","Bb","Gm","A"],4,1.0);theme(242.5,.95,lambda n,t,v:piano(n+12,t,.5));theme(251.2,.62,lambda n,t,v:box(n+12,t,.45))
# checking: light, curious
def pz(t0,t1,seq,b=.5,v=.8):
    t=t0;i=0
    while t<t1:
        c=[m(x) for x in CH[seq[(i//8)%len(seq)]]];p=(0,None,2,1,3,None,2,None)[i%8]
        if p is not None:pizz(c[p]+(12 if p else 0),t,v*r.uniform(.8,1.05))
        t+=b;i+=1
piano(m("D3"),257.4,.7);pads(257.4,265,["Dm","A"],3.8,.8);pz(265.7,275.6,["Dm","Gm","A"]);pads(265.7,276,["Dm","Gm"],5,.4)
piano(m("D3"),276.3,.8);pads(276.3,293.5,["Bb","F","Gm","A"],4.3,.75);arps(278,293.4,["Bb","F","Gm","A"],4.3,.42)
pz(294,310,["Dm","Bb","Gm","A"]);pads(294,310,["Dm","Bb","Gm","A"],4,.35);pz(311.8,325.4,["Dm","F","Gm","A"]);pads(311.8,325,["Dm","F","Gm","A"],4,.35)
arps(327.8,340.6,["Dm","Bb","Gm","A"],3.2,.5);pads(327.8,340.6,["Dm","Bb","Gm","A"],3.2,.55)
beats(341.4,354.2,1.5,.85);pads(341.4,352.6,["Dm","Em-"],5.6,.85,cut=1900);strings([m("D4"),m("Eb4"),m("G#4")],350,5.2,1,at=4.6,rl=.15,cut=2800,trem=7)
for n in("D2","D3","A3","F4"):piano(m(n),356.9,.9)
# ending
pads(357.8,389,["Dm","Bb","Gm","A","Dm","Bb","F","A"],3.95,.95);theme(359,1.0,lambda n,t,v:piano(n+12,t,.55));arps(367.6,382,["Dm","Gm","Bb","A"],3.5,.5);theme(384.8,.55,lambda n,t,v:piano(n+12,t,.6))
theme(389.7,.62,lambda n,t,v:box(n+12,t*1.0,.6));piano(m("D3"),389.6,.6)
# mix: room, tone, no low rumble
q=np.arange(int(2.6*SR))/SR;ir=np.stack([flt(r.normal(size=len(q))*np.exp(-q/.55),[260,4200],"band") for _ in(0,1)],1);ir/=np.sqrt((ir**2).sum(0))
W=dict(piano=(1.0,.40),box=(.75,.60),str=(1.5,.45),pulse=(.95,.05));out=np.zeros((N,2))
for k,(g,w) in W.items():
    x=B[k][:N]*g;x=np.stack([flt(x[:,c],38 if k=="pulse" else 75,"high") for c in(0,1)],1);out+=x
    for c in(0,1):out[:,c]+=w*fftconvolve(x[:,c],ir[:,c])[:N]
t=np.arange(N)/SR
def dip(a,b,f=.12):  # real silences
    global out;e=np.ones(N);i,j=int(a*SR),int(b*SR);n=int(f*SR);e[i:j]=0;e[max(0,i-n):i]=np.linspace(1,0,min(n,i));e[j:j+n//4]=np.linspace(0,1,n//4)[:N-j][:n//4];out*=e[:,None]
for a,b in((23.45,23.6),(102.35,102.95),(133.6,136.6),(191.7,193.05),(239.35,240.9),(355.35,356.85)):dip(a,b,.35)
out*=np.clip((395.0-t)/.12,0,1)[:,None]
out/=np.sqrt((out**2).mean());np.save("music.npy",out.astype("f4"))
wavfile.write("music.wav",SR,(out/np.abs(out).max()*.8*32767).astype("i2"));print("peak/rms",np.abs(out).max())
for a in range(0,396,33):
    s=out[a*SR:(a+33)*SR];print(a,round(20*np.log10(np.sqrt((s**2).mean())+1e-9),1),end=" | ")
