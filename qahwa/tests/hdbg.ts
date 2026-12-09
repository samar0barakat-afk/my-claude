import * as H from "./hand.js";
for(let k=0;k<300;k++){const G:any=H.create();let g=0;
 while(!G.over&&g++<5000){const s=G.cur;const L=H.legal(G,s);if(!L.length){console.log("STUCK",JSON.stringify({drawn:G.drawn,must:G.must,down:G.down[s],hand:G.hands[s],melds:G.melds.length,top:G.pile.at(-1)}));process.exit();}
  const id=s===0?L[Math.floor(Math.random()*L.length)].id:H.bot(G,s);H.act(G,s,id);}}
console.log("no stuck");
