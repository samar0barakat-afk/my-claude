{
// Shared table feel for the domino, card and backgammon pages:
// a countdown ring around the avatar of the player whose turn it is (red in the last 8 seconds),
// and, on your own turn, a soft tick every second for the last 5 seconds plus one buzz.
const A=window.APP;
let lastTick=-1,buzzed=0;
window.FEEL={
  // page: the page element; host: the element holding the current player's .mini-av;
  // deadline: ms timestamp; total: the full turn length in ms; mine: whether it is my turn.
  clock(page,host,deadline,total,mine){
    const av=host?.querySelector('.mini-av');
    page.querySelectorAll('.mini-av.tick').forEach(x=>{if(x!==av)x.classList.remove('tick','low');});
    if(!av||!deadline)return;
    const left=deadline-Date.now(),f=Math.max(0,Math.min(1,left/total));
    av.classList.add('tick');av.classList.toggle('low',left<8000);av.style.setProperty('--t',f.toFixed(3));
    if(!mine)return;
    const sec=Math.ceil(left/1000);
    if(sec>0&&sec<=5&&sec!==lastTick){lastTick=sec;A.sfx.tick?.();}
    if(sec<=5&&sec>0&&buzzed!==deadline){buzzed=deadline;try{navigator.vibrate?.([80,60,80])}catch{}}},
  stop(page){page.querySelectorAll('.mini-av.tick').forEach(x=>x.classList.remove('tick','low'));}};
}
