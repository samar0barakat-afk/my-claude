# credits.json from meta.json: photo key -> source, source -> [author, licence]. run from build dir
import json,re,html
import prep
M=json.load(open("../meta.json"))
short={"road1":"ForestWander","gorge2":"Janusz Sobolewski","sb1":"Internet Archive Book Images","roadsnow":"Debra Richardson","xmashouse":"K. W. Gullers","smi1":"dbking","xtree":"National Photo Company","ellis3":"Library of Congress","sar2":"","muss":"Istituto Luce","stair":"Raphael Panhuber","manhat":"Moral Constraints","cur1":"Christoph Michels","walk":"Giuseppe Milo","win1":"daryl_mitchell","hall2":"Patrick Fitzgerald","fire5":"KoS","news1":"Loco Steve","xroom":"Will Szal","burn1":"Pixel.la","vert":"علاء","fire3":"Dawn Armfield","toy1":"louis magnotti","bedw":"Viktoria Hall-Waldhauser"}
A=dict(prep.A);src={k:("clock1" if v[0].startswith("clk") else v[0]) for k,v in A.items()};src.update(bill="bill2",billw=["bill2","road1"],blank="bill2")
cr={}
for s in sorted({x for v in src.values() for x in ([v] if isinstance(v,str) else v)}):
    if s not in M:print("no meta",s);continue
    m=M[s];a=re.sub("<[^>]+>","",html.unescape(m["artist"])).strip().split("\n")[0]
    a=short.get(s,re.split(r" from |,|\(|/",a)[0].strip()[:28]);l=m["lic"].replace("Public domain","ملكية عامة").replace("No restrictions","بدون قيود معروفة")
    if l=="Pexels License":l="Pexels" if a!="Pexels" else "رخصة مجانية"
    cr[s]=[a or "مجهول",l]
json.dump({"src":src,"cr":cr},open("credits.json","w"),ensure_ascii=False)
for s,v in cr.items():print(s,v,end=" ; ")
