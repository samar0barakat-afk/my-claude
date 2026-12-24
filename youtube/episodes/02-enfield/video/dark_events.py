# place the bells in the speaker's own pauses; swells lead into chapters; silence before key lines
import json,random
S=[(a,b) for a,b,_ in json.load(open("../v2/subs.json"))];random.seed(5);E=json.load(open("dark_events.json"));old=[b for b in E["bells"] if 201.6<=b[0]<257.3]
SIL=[[23.2,23.9],[102.2,103.2],[133.4,136.4],[191.7,193.0],[213.8,214.8],[239.6,241.25],[355.3,356.8],[394.9,396.2]]
N=[587.3,698.5,880,932.3,1046.5,1174.7,1244.5];out=[];last=-9;pi=2
ends=[(S[i][1],S[i+1][0]) for i in range(len(S)-1)]+[(S[-1][1],396)]
for a,b in [(0,S[0][0]+.1)]+ends:
    g=b-a
    if g<.35 or 201<=a<257.3:continue
    t=a+.08;check=257.3<=t<340;mn=5.2 if check else 3.1
    if t-last<mn or any(x-.4<=t<y+.1 for x,y in SIL) or t>392:continue
    k=1 if g<1.3 else 2
    for j in range(k):
        pi=max(0,min(6,pi+random.choice([-3,-2,-1,1,2,3])));out.append([round(t+j*random.uniform(.5,.7),2),N[pi],round(random.uniform(.6,.9)*(.85 if check else 1),2)])
    last=t
E=dict(bells=sorted(out+old),swell=[[16,23.2,5],[43,51.2,5],[97,102.2,6],[128,133.4,6],[158,161.9,4],[186,191.7,5],[210.5,213.75,6],[232.5,239.6,5],[253.5,257.2,5],[285,289.3,4],[346,355.3,6],[384,392,3]],silence=SIL)
json.dump(E,open("dark_events.json","w"));B=[b[0] for b in E["bells"]];print(len(B),"bells; per 40s",[sum(x<=b<x+40 for b in B) for x in range(0,400,40)],"max gap",max(y-x for x,y in zip(B,B[1:])))
