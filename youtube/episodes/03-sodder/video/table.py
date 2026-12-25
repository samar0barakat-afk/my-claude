# rows of the photo table for README.md and the credit line for the description. run from build dir: table.py -> table.md credits.txt
import json,re,html,os
H=os.path.dirname(os.path.abspath(__file__));M=json.load(open("../meta.json"));C=json.load(open("credits.json"));X=json.load(open("idx.json"));S=open(H+"/scenes.js").read()
use={}
for l in S.split("\n"):
    m=re.match(r"^\[(\d+),\(t",l)
    if not m:continue
    ks=[k for k in C["src"] if f"'{k}'" in l]
    for a in re.findall(r"time\('(\d+:\d+)'",l):ks.append("clk"+a.replace(":",""))
    t=max(0,X[int(m[1])][0]-.18) if int(m[1]) else 0
    for k in ks:
        v=C["src"][k]
        for s in ([v] if isinstance(v,str) else v):use.setdefault(s,[]).append(int(t))
L=lambda t:f"{t//60}:{t%60:02d}"
O=[]
for s,ts in sorted(use.items(),key=lambda a:(a[1][0],a[0])):
    m=M[s];a=re.sub("<[^>]+>","",html.unescape(m["artist"])).strip().split("\n")[0];a=C["cr"][s][0] if len(a)>40 or not a else a
    l=C["cr"][s][1];lu=m.get("licurl");O.append(f"| {'، '.join(L(t) for t in sorted(set(ts)))} | {m['title']} | {a} | {f'[{l}]({lu})' if lu else l} | [{"Pexels" if "pexels" in m["page"] else "Library of Congress" if "loc.gov" in m["page"] else "Commons"}]({m['page'].replace('(','%28').replace(')','%29')}) | لأ |")
open("table.md","w").write("\n".join(O)+"\n")
seen=[];[seen.append(f"{a} ({l})") for a,l in (C["cr"][s] for s in use) if f"{a} ({l})" not in seen];open("credits.txt","w").write("، ".join(seen)+"\n")
print(len(use),"photos used;",len([s for s in C["cr"] if s not in use]),"in credits.json but unused:",[s for s in C["cr"] if s not in use],"; missing file:",[s for s in use if not os.path.exists(f"../im/{s}.jpg")])
