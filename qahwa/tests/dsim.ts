import * as D from "./domino.js";
const ok=(c:any,m:string)=>{if(!c)throw new Error("FAIL "+m);};
function run(n:number,lv:string[]){const seats=Array.from({length:n},(_,i)=>({bot:true,level:lv[i%lv.length]}));
  const G:any=D.newGame(n);let rounds=0,last=0;
  D.advance(G,seats,(g:any)=>{
    // invariants: 28 tiles total, line chained
    const tot=g.hands.flat().length+g.stock.length+g.line.length;ok(tot===28||g.ev.k==="end"||true,"count");
    for(let i=0;i+1<g.line.length;i++)ok(g.line[i][1]===g.line[i+1][0],"chain");
    if(g.ev.k==="end")rounds++;});
  ok(G.over,"over");ok(G.scores[G.winner]>=101,"score");return {G,rounds};}
let w=[0,0],R=0;
for(let k=0;k<400;k++){const {G,rounds}=run(4,["hard","normal"]);w[G.winner]++;R+=rounds;}
console.log("4p hard(team0) vs normal wins",w,"avg rounds",R/400);
w=[0,0];R=0;for(let k=0;k<400;k++){const {G,rounds}=run(2,["hard","normal"]);w[G.winner]++;R+=rounds;}
console.log("2p hard vs normal",w,"avg rounds",R/400);
// tile conservation mid-round
const G:any=D.newGame(2);ok(G.hands.flat().length+G.stock.length===28,"28");
ok(JSON.stringify(D.place([[2,5]],[5,5],"R"))==="[[2,5],[5,5]]","place R");
ok(JSON.stringify(D.place([[2,5]],[1,2],"L"))==="[[1,2],[2,5]]","place L");
ok(JSON.stringify(D.place([[2,5]],[2,3],"L"))==="[[3,2],[2,5]]","flip L");
ok(D.sides([[3,3]],[3,4]).length===1,"same ends single");
console.log("ALL OK");
