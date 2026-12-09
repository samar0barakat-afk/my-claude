import { handle as G } from "./fn.ts"; import { handle as M } from "./meta_fn.ts"; import { db } from "./mock.mjs";
const err=async(p:any)=>{try{await p;return 'OK'}catch(e:any){return 'ERR '+e.message}};
const a:any=await G({action:'register',username:'samar',password:'secret1'});
const b:any=await G({action:'register',username:'omar',password:'secret1'});
console.log('add self', await err(M({action:'friend_add',session:a.session,username:'samar'})));
console.log('add', await err(M({action:'friend_add',session:a.session,username:'Omar'})));
console.log('ping omar', JSON.stringify(await M({action:'ping',session:b.session})));
console.log('friends omar', JSON.stringify(await M({action:'friends',session:b.session})));
console.log('accept', await err(M({action:'friend_accept',session:b.session,username:'samar'})));
console.log('dm', await err(M({action:'dm_send',session:a.session,username:'omar',text:'يلا نلعب'})));
console.log('ping omar unread', (await M({action:'ping',session:b.session}) as any).unread);
console.log('dm_list', JSON.stringify((await M({action:'dm_list',session:b.session,username:'samar'}) as any).messages));
console.log('unread after', (await M({action:'ping',session:b.session}) as any).unread);
// stake room + invite
console.log('guest stake', await err(G({action:'create',name:'x',stake:500})));
const c:any=await G({action:'create',session:a.session,stake:500,mode:'complex'});
console.log('invite', await err(M({action:'invite',session:a.session,username:'omar',code:c.code})));
console.log('omar invites', JSON.stringify((await M({action:'ping',session:b.session}) as any).invites));
console.log('guest join stake', await err(G({action:'join',code:c.code,name:'g'})));
const j:any=await G({action:'join',code:c.code,session:b.session});
await G({action:'start',code:c.code,token:c.token});
const pa=db.profiles.find((p:any)=>p.username==='samar'), pb=db.profiles.find((p:any)=>p.username==='omar');
console.log('after stake coins', pa.coins, pb.coins, 'seat2', JSON.stringify(db.rooms[0].seats[2]));
// play out
const J=await import('./game.js'); let n=0;
while(!db.room_secrets[0].game.over&&n<800){const Gm=db.room_secrets[0].game;const tk=Gm.cur===0?c.token:Gm.cur===2?j.token:null;
  if(tk){const s=Gm.cur;let done=false;for(let ci=0;ci<Gm.hands[s].length&&!done;ci++){const ms=J.gen(Gm,s,Gm.hands[s][ci],Gm.mode);if(ms.length){const best=J.botChoose(Gm,s,'game');await G({action:'play',code:c.code,token:tk,ci:best.ci,keys:best.move?best.move.keys:null});done=true;}}
    if(!done)await G({action:'play',code:c.code,token:tk,ci:0});}
  n++;}
const st=db.rooms[0].state;console.log('over',st.over,'winner',st.winner,'kills',JSON.stringify(db.room_secrets[0].game.kills),'rewards',JSON.stringify(st.rewards));
console.log('coins', pa.coins, pb.coins, 'xp', pa.xp, 'lvl')
const mi:any=await M({action:'missions',session:a.session});console.log('missions',JSON.stringify(mi.missions.map((m:any)=>[m.key,m.progress,m.claimed])), 'level', mi.level, mi.xp, mi.to);
console.log('claim play5', await err(M({action:'claim',session:a.session,key:'play5'})));
console.log('claim complex1', await err(M({action:'claim',session:a.session,key:'complex1'})));
console.log('buy gold frame', await err(M({action:'buy',session:a.session,item:'frame:gold'})), pa.coins, JSON.stringify(pa.equipped));
console.log('buy again', await err(M({action:'buy',session:a.session,item:'frame:gold'})));
console.log('equip none', await err(M({action:'equip',session:a.session,item:'frame:none'})), JSON.stringify(pa.equipped));
console.log('equip unowned', await err(M({action:'equip',session:a.session,item:'theme:gold'})));
console.log('remove', await err(M({action:'friend_remove',session:b.session,username:'samar'})), 'dm after', await err(M({action:'dm_send',session:a.session,username:'omar',text:'x'})));
console.log('bots', JSON.stringify(db.rooms[0].seats.filter((s:any)=>s.bot).map((s:any)=>[s.name,s.photo])));
