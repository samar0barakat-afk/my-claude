# phrase-anchored effects + bell/swell/silence plan. run from build dir: sound.py VOICE -> v.npy sfx_only.npy dark_events.json
import numpy as np,json,sys,subprocess,random
from scipy.signal import butter,sosfilt,fftconvolve
X=json.load(open("idx.json"));I=lambda n,o=0:X[n][0]+o;E=lambda n:X[n][1]
SR=48000;D=604.5;N=int(D*SR);r=np.random.default_rng(7);out=np.zeros((N,2))
def bp(x,a,b,o=2):return sosfilt(butter(o,[a,b],"band",fs=SR,output="sos"),x)
def lp(x,a,o=2):return sosfilt(butter(o,a,"low",fs=SR,output="sos"),x)
def T(d):return np.arange(int(d*SR))/SR
def env(n,a,d):t=np.arange(n)/SR;return np.minimum(t/a,1)*np.exp(-np.maximum(t-a,0)/d)
ir=np.stack([lp(r.normal(size=int(1.6*SR))*np.exp(-T(1.6)[:int(1.6*SR)]/.35),3500) for _ in(0,1)],1);ir/=np.sqrt((ir**2).sum(0))
def put(x,t,db,pan=0,wet=.35):
    x=x/np.abs(x).max()*10**(db/20);y=np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)],1)*1.41
    w=np.stack([fftconvolve(y[:,k],ir[:,k]) for k in(0,1)],1);i=int(t*SR)
    for z,g in((y,1),(w,wet)):z=z[:max(0,N-i)];out[i:i+len(z)]+=z*g
def knock(seed=0,f0=95):
    t=T(.35);q=np.random.default_rng(seed);f=f0+q.uniform(-8,8);return np.sin(2*np.pi*f*t)*np.exp(-t/.05)+.6*np.sin(2*np.pi*f*2.3*t)*np.exp(-t/.03)+.35*bp(q.normal(size=len(t)),300,2200)*np.exp(-t/.012)
def boom():t=T(3);n=len(t);return np.sin(2*np.pi*(38*t+22*.18*(1-np.exp(-t/.18))))*env(n,.01,.7)+.05*lp(r.normal(size=n),200)*env(n,.01,.5)
def rise(d=1.):t=T(d);return bp(r.normal(size=len(t)),200,1800)*(t/d)**3
def fade(x,a,b):n=len(x);t=np.arange(n)/SR;return x*np.clip(np.minimum(t/a,(n/SR-t)/b),0,1)
def wind(d):
    t=T(d);n=len(t);m=np.interp(t,np.arange(0,d+1.5,1.1),r.uniform(.25,1,len(np.arange(0,d+1.5,1.1))));return fade((bp(r.normal(size=n),250,700)+.5*bp(r.normal(size=n),600,1500)*m)*m,1.2,1.4)
def fire(d):
    t=T(d);n=len(t);x=1.1*lp(r.normal(size=n),260)*(.7+.3*np.sin(2*np.pi*.7*t+1));y=np.zeros(n)
    for _ in range(int(d*17)):
        i=r.integers(0,max(1,n-3000));L=int(r.uniform(.002,.012)*SR);y[i:i+L]+=r.normal(size=L)*np.exp(-np.arange(L)/(L*.3))*r.uniform(.2,1)**2
    return fade(x/np.abs(x).max()*.55+bp(y,900,7500)/np.abs(y).max()*1.2,.8,1.0)
def ring(d=.95):   # old bell telephone
    t=T(d);g=(np.sin(2*np.pi*20*t)>0).astype(float);g=lp(g,120,1);x=sum(a*np.sin(2*np.pi*f*t+p) for f,a,p in((1240,1,0),(1545,.8,1),(2870,.35,2),(3710,.25,.5),(5320,.12,0)));return fade(x*(.35+.65*g),.005,.25)
def clink(seed):
    q=np.random.default_rng(seed);t=T(.7);f=q.uniform(2300,3600);return sum(a*np.sin(2*np.pi*f*h*t)*np.exp(-t/d) for h,a,d in((1,1,.16),(1.47,.6,.11),(2.09,.5,.07),(2.9,.3,.04)))*np.minimum(t/.001,1)
def ball(d):  # rolling away on a roof
    t=T(d);n=len(t);k=np.zeros(n);p=0;f=11.
    while p<d-.05:i=int(p*SR);L=min(n-i,int(.05*SR));k[i:i+L]+=np.exp(-np.arange(L)/SR/.012)*r.uniform(.5,1);f=11-4*p/d;p+=1/f*r.uniform(.85,1.15)
    return fade((bp(r.normal(size=n),120,900)*(.25+k)),.05,.7)
def click():t=T(.12);x=bp(r.normal(size=len(t)),1500,9000);return x*(np.exp(-t/.004)+.7*np.where(t>.055,np.exp(-(t-.055)/.006),0))
def spark():t=T(.5);x=bp(r.normal(size=len(t)),1800,9000);return x*(np.interp(t,np.arange(0,.55,.02),(r.uniform(0,1,28)>.55)*r.uniform(.3,1,28)))*np.exp(-t/.25)
def creak(d=1.5):t=T(d);n=len(t);f=55+35*np.sin(np.pi*t/d)+8*np.sin(2*np.pi*3*t);p=np.cumsum(f)/SR;return bp(np.where(p%1<.08,1.,0.)*r.uniform(.6,1,n),350,2600)*np.sin(np.pi*t/d)
def glass():
    t=T(1.0);x=bp(r.normal(size=len(t)),2500,11000)*np.exp(-t/.05);
    for _ in range(16):
        o=r.uniform(.02,.5);i=int(o*SR);q=t[:len(t)-i];x[i:]+=np.sin(2*np.pi*r.uniform(2500,7000)*q)*np.exp(-q/r.uniform(.02,.09))*r.uniform(.1,.5)
    return x
def whoosh(d=1.1):t=T(d);x=lp(bp(r.normal(size=len(t)),150,1600),1500);return x*np.sin(np.pi*np.clip(t/d,0,1))**2
# chapter hits
put(boom(),.05,-20)
for n,o in((8,0),(18,-.1),(49,0),(111,0),(129,0),(190,0),(207,0),(230,0),(247,.7)):put(rise(1.0),I(n,o)-1.0,-34,wet=.5);put(boom(),I(n,o),-21)
for n,o,g in((17,0,-24),(23,0,-24),(45,0,-21),(88,.2,-23),(93,.4,-23),(96,0,-24),(115,0,-23),(153,.4,-23),(183,0,-24),(200,0,-25),(215,0,-24),(265,0,-22)):put(boom(),I(n,o),g)
# weather and fire beds, very low
for a,b in((0,7),(49,50),(55,58),(77,79),(94,107),(137,139),(140,143),(214,216)):
    s=I(a,-.6) if a else 0;put(wind(I(b)-s+1.2),max(0,s),-35,wet=.2)
for a,b in((13,14),(82,86),(87,90),(116,117),(139,140),(154,155),(185,188),(248,251),(253,254)):put(fire(I(b)-I(a)+1.1),I(a,-.4),-31,wet=.15)
# story beats
put(spark(),I(41,.1),-27);put(spark(),I(120,.3),-28);put(creak(),I(19,.2),-33,.3)
for k in(0,1.0):put(ring(),I(61)+k-.05,-24 if k==0 else -27,.15)   # rings before she speaks over it
put(click(),E(68)+.02,-24)
for j,(o,p) in enumerate(((.95,-.4),(1.35,.5),(1.62,-.1),(2.1,.3),(2.45,-.5))):put(clink(j),I(67,o),-29,p,.6)
put(click(),I(75,.4),-24);put(whoosh(.7),I(75,1.1),-34);put(click(),I(75,2.1),-24)
put(knock(1,70),I(77,.55),-15);put(boom(),I(77,.55),-20);put(ball(1.9),I(78,.6),-24,-.3,.6)
put(glass(),I(91,.25),-24,.2)
put(whoosh(.5),I(129,-.35),-30)
for q in(0,.55,1.15,1.6):put(whoosh(1.1),I(142,q),-30,(-.6,.6,-.3,.4)[[0,.55,1.15,1.6].index(q)]);put(boom(),I(142,q)+1.1,-29)
put(knock(4,120),I(122),-20);put(click(),I(166,.3),-30)
put(creak(1.7),I(246,.1),-30,.2);put(creak(1.2),I(278,.2),-34,.2)
out*=np.clip((X[280][0]-np.arange(N)/SR)/.6,0,1)[:,None]           # nothing under or after the last words
v=np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",sys.argv[1],"-ac","1","-ar","48000","-f","f32le","-"],capture_output=True).stdout,"<f4")[:N].astype(float);v=np.pad(v,(0,N-len(v)))*10**(-2.9/20)   # mono file played on two speakers: -2.9 dB lands the final mix at -14 LUFS
vb=np.sqrt(lp(v**2,3,1).clip(0));out*=(1-.35*np.clip(vb/.06,0,1))[:,None]
np.save("sfx_only.npy",out.astype("f4"));np.save("v.npy",v.astype("f4"))
# music plan: bells sit in her own pauses; silence before the key lines
random.seed(5);SIL=[[E(b)-.1,I(b+1)+o] for b,o in((7,.2),(16,.3),(44,.6),(76,.5),(87,.2),(92,.4),(110,.1),(114,.1),(128,.2),(206,.2),(264,.2),(279,.1))]
NT=[587.3,698.5,880,932.3,1046.5,1174.7,1244.5];B=[];last=-9;pi=2;ends=[(X[i][1],X[i+1][0]) for i in range(280)]
for i,(a,b) in enumerate([(0,X[0][0]+.1)]+ends):
    if b-a<.45:continue
    t=a+.08;chk=I(231)<=t<I(262);mn=5.6 if chk else 3.4
    if t-last<mn or any(x-.4<=t<y+.1 for x,y in SIL) or t>I(278):continue
    for j in range(1 if b-a<1.1 else 2):pi=max(0,min(6,pi+random.choice([-3,-2,-1,1,2,3])));B.append([round(t+j*random.uniform(.5,.7),2),NT[pi],round(random.uniform(.6,.9)*(.85 if chk else 1),2)])
    last=t
SW=[[I(a),I(b),k] for a,b,k in((12,17,5),(24,27,4),(42,45,6),(69,77,6),(80,86,6),(89,93,5),(97,101,4),(107,111,6),(124,129,5),(140,142,5),(181,183,5),(201,207,6),(226,230,5),(243,247,5),(263,265,5),(270,273,3))]
json.dump(dict(bells=B,swell=SW,silence=SIL),open("dark_events.json","w"));b=[x[0] for x in B];print(len(b),"bells per 60 s",[sum(x<=q<x+60 for q in b) for x in range(0,600,60)],"largest gap",round(max(y-x for x,y in zip(b,b[1:])),1),"sfx peak dB",round(20*np.log10(np.abs(out).max()),1))
