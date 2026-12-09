import { handle } from "./domino_fn.ts"; import { handle as game } from "./fn.ts"; import { db } from "./mock.mjs"; import * as D from "./domino.js";
const ok=(c:any,m:string)=>{if(!c)throw new Error("FAIL "+m);console.log("ok",m);};
const err=async(f:any)=>{try{await f();return null}catch(e:any){return e.message}};
const s=(await game({action:"register",username:"ddd",password:"secret1",name:"ddd"})).session;
const room=(c:string)=>db.domino_rooms.find((x:any)=>x.code===c), sec=(c:string)=>db.domino_secrets.find((x:any)=>x.room_id===room(c).id);
for(const n of [4,2]){
  const r=await handle({action:"create",bots:true,n,session:s});
  ok(room(r.code).status==="playing"&&room(r.code).seats.length===n&&room(r.code).seats[1].bot,n+"p bot table starts");
  const st=room(r.code).state;ok(st.counts.length===n&&!("hands" in st),"public state hides hands");
  let k=0,first=true;
  while(!room(r.code).state.over&&k<800){const G=sec(r.code).game;if(G.cur!==0)throw "not my turn "+G.cur;
    const h=(await handle({action:"hand",code:r.code,token:r.token})).hand;ok(first?h.length>0:true,"hand");
    const L=D.legal(G,0);if(!L.length)throw "human stuck with no moves";
    if(first){ok(/مش مسموحة/.test(await err(()=>handle({action:"play",code:r.code,token:r.token,tile:"9-9",side:"R"}))),"illegal rejected");first=false;}
    await handle({action:"play",code:r.code,token:r.token,tile:D.tkey(L[0].t),side:L[0].side});k++;}
  const S=room(r.code).state;ok(S.over&&S.scores[S.winner]>=101,`${n}p finished after ${k} turns, scores ${S.scores}`);
  ok(S.frames.length>0&&S.result,"frames + result");
  await handle({action:"rematch",code:r.code,token:r.token});ok(!room(r.code).state.over&&room(r.code).state.scores[0]===0,"rematch");
}
ok(db.profiles[0].games===2,"stats counted for account");
// friends 4p: create, two join, host starts (one bot)
const a=await handle({action:"create",n:4,name:"a",avatar:"🐼"});
const b=await handle({action:"join",code:a.code,name:"b",avatar:"🐼"}),c=await handle({action:"join",code:a.code,name:"c",avatar:"🐼"});
ok(b.seat===2&&c.seat===1,"join seats partner first");
ok(/صاحب/.test(await err(()=>handle({action:"start",code:a.code,token:b.token}))),"only host starts");
await handle({action:"start",code:a.code,token:a.token});ok(room(a.code).seats[3].bot&&room(a.code).status==="playing","host start fills bot");
const G=sec(a.code).game;const tok=[a,c,b][[0,1,2].indexOf(G.cur)]?.token;
const wrong=[a,c,b].find(x=>x.seat!==G.cur);ok(/دورك/.test(await err(()=>handle({action:"play",code:a.code,token:wrong!.token,tile:"6-6",side:"R"}))),"turn enforced");
// timeout -> bot
sec(a.code).game.deadline=Date.now()-5000;const cur=sec(a.code).game.cur;await handle({action:"timeout",code:a.code,token:a.token});
ok(room(a.code).seats[cur].away,"timed-out player replaced by bot");
const who=[a,c,b].find(x=>x.seat===cur)!;await handle({action:"back",code:a.code,token:who.token});ok(!room(a.code).seats[cur].away,"back");
// 2p join starts immediately
const x=await handle({action:"create",n:2,name:"x",avatar:"🐼"});await handle({action:"join",code:x.code,name:"y",avatar:"🐼"});
ok(room(x.code).status==="playing"&&!room(x.code).seats[1].bot,"2p friend table starts on join");
// quick
const q1=await handle({action:"quick",n:4,name:"q1",avatar:"🐼"}),q2=await handle({action:"quick",n:4,name:"q2",avatar:"🐼"});
ok(q1.code===q2.code&&q2.seat===2,"quick pairs");
const q3=await handle({action:"quick",n:2,name:"q3",avatar:"🐼"});ok(q3.code!==q1.code,"quick keeps 2p and 4p apart");
room(q1.code).starts_at=new Date(Date.now()-1000).toISOString();await handle({action:"autostart",code:q1.code,token:q2.token});
ok(room(q1.code).status==="playing"&&room(q1.code).seats.filter((s:any)=>s.bot).length===2,"quick autostart with bots");
await handle({action:"leave",code:x.code,token:x.token});ok(room(x.code).seats[0].away,"leaver replaced");
console.log("ALL OK");
