import * as T from "./tawla.js";
// random games: every move the client would offer must replay to a legal turn on the server
let checked=0,maxMs=0;
for(let g=0;g<60;g++){let b=T.START(),p=0,n=0;
  while(!T.won(b,0)&&!T.won(b,1)&&n<400){const d=T.roll();const made:any[]=[];
    for(;;){const t0=performance.now();const o=T.nextMoves(b,p,d,made);maxMs=Math.max(maxMs,performance.now()-t0);if(!o.length)break;made.push(o[Math.floor(Math.random()*o.length)]);}
    const nb=T.replay(b,p,d,made.map(m=>[m[0],m[1],m[2]]));if(!nb)throw "client path rejected "+JSON.stringify({d,made});
    const legalLen=T.turns(b,p,d)[0].moves.length;if(made.length!==legalLen)throw "length";
    b=nb;p=1-p;n++;checked++;}}
console.log({checked,maxMs:maxMs.toFixed(1)});
