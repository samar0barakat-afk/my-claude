import numpy as np
from scipy.signal import butter,sosfiltfilt,welch
SR=48000;m=np.load("mus_lv.npy").mean(1);v=np.load("v.npy")
db=lambda x:round(20*np.log10(np.sqrt((x**2).mean())+1e-9),1)
f=480*10;n=len(m)//f;mv=np.array([db(v[i*f:(i+1)*f]) for i in range(n)]);mm=np.array([db(m[i*f:(i+1)*f]) for i in range(n)])
s=mv>-28;print("under speech: voice",mv[s].mean().round(1),"music",mm[s].mean().round(1),"loudest 5%",np.percentile(mm[s],95),"min margin(1%)",np.percentile((mv-mm)[s],1).round(1));g=mv<-50
print("gaps",g.sum()*.1,"s music",mm[g].mean().round(1),np.percentile(mm[g],90))
F,Px=welch(m,SR,nperseg=32768);tot=Px.sum()
for a,b in((20,80),(80,160),(160,300),(300,1000),(1000,4000)):print(a,b,round(100*Px[(F>=a)&(F<b)].sum()/tot,1),"%",end=" | ")
i=np.argsort(Px)[::-1][:8];print("\ntop",[(round(F[j]),round(100*Px[j]/tot,1)) for j in i])
for a,b in((102.45,102.9),(134,136.5),(192.1,193),(239.7,240.85),(355.7,356.8),(395.1,396)):print(a,db(m[int(a*SR):int(b*SR)]),end=" ")
