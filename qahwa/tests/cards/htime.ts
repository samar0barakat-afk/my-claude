import * as H from "./hand.js";
let worst=0,tot=0,n=0;
for(let k=0;k<20;k++){const G:any=H.create();let g=0;while(!G.over&&g++<5000){const s=G.cur;const t=performance.now();H.legal(G,s);const id=H.bot(G,s);const d=performance.now()-t;worst=Math.max(worst,d);tot+=d;n++;H.act(G,s,id);}}
console.log("avg ms",(tot/n).toFixed(2),"worst",worst.toFixed(1));
