import csv,sys
w={'demand':0.25,'earning':0.25,'production':0.2,'low_risk':0.15,'low_competition':0.15}
rows=list(csv.DictReader(open(sys.argv[1])))
for r in rows: r['score']=round(sum(float(r[k])*v for k,v in w.items())*20,1)
for i,r in enumerate(sorted(rows,key=lambda r:-r['score']),1): print(i,r['score'],r['name'],sep=' | ')
