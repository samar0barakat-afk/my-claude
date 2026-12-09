import { handle } from "./fn.ts"; import { db } from "./mock.mjs";
const err=async(p:any)=>{try{await p;return 'OK'}catch(e:any){return 'ERR '+e.message}};
console.log('bad user', await err(handle({action:'register',username:'a b',password:'123456'})));
const r:any=await handle({action:'register',username:'Samar',password:'secret1',name:'سمر',avatar:'🦁'});
console.log('registered', r.profile);
console.log('dup', await err(handle({action:'register',username:'samar',password:'xxxxxx'})));
console.log('bad pw', await err(handle({action:'login',username:'samar',password:'nope'})));
const l:any=await handle({action:'login',username:'SAMAR',password:'secret1'}); console.log('login ok', !!l.session);
const d:any=await handle({action:'daily',session:l.session}); console.log('daily coins', d.profile.coins, 'again:', await err(handle({action:'daily',session:l.session})));
// play a complex game vs bots as account, then force finish via timeouts until over
const c:any=await handle({action:'create',session:l.session,mode:'complex'}); console.log('room seat', JSON.stringify(db.rooms[0].seats[0]), 'mode', db.rooms[0].mode);
await handle({action:'start',code:c.code,token:c.token});
let n=0; while(!db.room_secrets[0].game.over && n<500){ const G=db.room_secrets[0].game;
  if(G.cur===0){ const J=await import('./game.js'); const hand=G.hands[0]; let done=false;
    for(let ci=0;ci<hand.length&&!done;ci++){const ms=J.gen(G,0,hand[ci],G.mode); if(ms.length){await handle({action:'play',code:c.code,token:c.token,ci,keys:ms[0].keys});done=true;}}
    if(!done) await handle({action:'play',code:c.code,token:c.token,ci:0});
  } n++; }
const st=db.rooms[0].state; console.log('over',st.over,'winner',st.winner,'rewards',JSON.stringify(st.rewards),'mode',st.mode,'turns',n);
console.log('profile after', (await handle({action:'me',session:l.session}) as any).profile);
console.log('leaderboard', JSON.stringify((await handle({action:'leaderboard'}) as any).players));
