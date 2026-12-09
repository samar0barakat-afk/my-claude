import * as J from "./game.js";
let stuck=0,done=0,turns=0;
for(let g=0;g<300;g++){const mode=g%2?"complex":"classic";const G=J.newGame(mode);let k=0;
  while(!G.over&&k<5000){const pl=G.cur;if(!G.hands[pl].length){stuck++;console.log("empty hand cur",pl,G.hands.map(h=>h.length));break;}
    const {ci,move}=J.botChoose(G,pl,["normal","wasim","mazo","game"][pl]);J.apply(G,pl,ci,move,["a","b","c","d"]);k++;}
  if(G.over)done++;else if(k>=5000)stuck++;turns+=k;}
console.log({done,stuck,avg:turns/300});
