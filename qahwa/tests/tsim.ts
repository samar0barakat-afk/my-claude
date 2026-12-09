import * as T from "./tawla.js";
let wins=[0,0],moves=0,maxT=0;
for(let g=0;g<200;g++){let b=T.START(),p=g%2,n=0;
  while(!T.won(b,0)&&!T.won(b,1)&&n<2000){const d=T.roll();const t0=performance.now();const t=T.botTurn(b,p,d,p?"hard":"normal");maxT=Math.max(maxT,performance.now()-t0);
    const tot=b.pts.reduce((a,x)=>a+Math.abs(x),0)+b.bar[0]+b.bar[1]+b.off[0]+b.off[1];if(tot!==30)throw "count "+tot;
    b=t.b;p=1-p;n++;moves++;}
  if(n>=2000)throw "stuck";wins[T.won(b,0)?0:1]++;}
console.log({wins,avgTurns:moves/200,maxMs:maxT.toFixed(1)});
// doubles check
const b=T.START();console.log(T.turns(b,0,[6,6]).length,T.turns(b,0,[3,1]).length);
