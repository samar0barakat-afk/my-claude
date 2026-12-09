import { handle } from "./fn.ts"; import { db } from "./mock.mjs";
const r:any=await handle({action:'register',username:'tester',password:'secret1'});
// tiny valid jpeg header
const jpg='data:image/jpeg;base64,'+Buffer.from([0xff,0xd8,0xff,0xe0,1,2,3]).toString('base64');
const p:any=await handle({action:'photo',session:r.session,data:jpg}); console.log('photo', p.profile.photo);
try{await handle({action:'photo',session:r.session,data:'data:image/png;base64,AAAA'})}catch(e:any){console.log('bad', e.message)}
const c:any=await handle({action:'create',session:r.session,mode:'complex'});
await handle({action:'start',code:c.code,token:c.token});
console.log('seats', JSON.stringify(db.rooms[0].seats.map((s:any)=>[s.name,s.persona,!!s.photo])));
let says=0,n=0; const J=await import('./game.js');
while(!db.room_secrets[0].game.over&&n<400){const G=db.room_secrets[0].game;
  if(G.cur===0){let done=false;for(let ci=0;ci<G.hands[0].length&&!done;ci++){const ms=J.gen(G,0,G.hands[0][ci],G.mode);if(ms.length){await handle({action:'play',code:c.code,token:c.token,ci,keys:ms[0].keys});done=true;}}
    if(!done)await handle({action:'play',code:c.code,token:c.token,ci:0});
    for(const f of db.rooms[0].state.frames) if(f.say){says++; if(says<6) console.log('  say', JSON.stringify(f.say));}}
  n++;}
console.log('over',db.rooms[0].state.over,'says',says,'last',JSON.stringify(db.rooms[0].state.frames.at(-1).say));
