const game=process.argv[2], mode=process.argv[3]||"", N=+process.argv[4]||200;
const E=await import(`./${game}.js`);
let steps=0,wins:any={};
for(let k=0;k<N;k++){const o:any={mode,n:+mode||undefined};const G:any=E.create(o);let g=0;
  while(!G.over&&g++<20000){const s=G.cur;const L=E.legal(G,s);if(!L.length)throw new Error("no legal for "+s+" phase "+G.phase);
    const id=E.bot(G,s,(s%2)^(+process.env.SW||0)?"hard":"normal");if(!L.some((x:any)=>x.id===id))throw new Error("bot illegal "+id+" "+JSON.stringify(L));E.act(G,s,id);steps++;}
  if(!G.over)throw new Error("not over");for(const w of G.winners)wins[w]=(wins[w]||0)+1;}
console.log(game,mode,"ok, steps/game",Math.round(steps/N),"wins",JSON.stringify(wins));
