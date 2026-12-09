import { handle } from "./tawla_fn.ts"; import { handle as game } from "./fn.ts"; import { db } from "./mock.mjs"; import * as T from "./tawla.js";
const ok=(c:any,m:string)=>{if(!c)throw new Error("FAIL "+m);console.log("ok",m);};
const err=async(f:any)=>{try{await f();return null}catch(e:any){return e.message}};
const s=(await game({action:"register",username:"aaa",password:"secret1",name:"aaa"})).session;
// vs bot: play until finished by always choosing a legal turn ourselves
const r=await handle({action:"create",bots:true,session:s});
let room=()=>db.tawla_rooms.find((x:any)=>x.code===r.code);
ok(room().status==="playing"&&room().seats[1].bot,"bot table starts");
let n=0;while(!room().state.over&&n<500){const S=room().state;if(S.cur!==0)throw "not my turn";
  const t=T.turns(S.b,0,S.dice)[0];
  if(n===0)ok(/مش مسموحة/.test(await err(()=>handle({action:"play",code:r.code,token:r.token,moves:[[23,1]]}))),"illegal rejected");
  await handle({action:"play",code:r.code,token:r.token,moves:t.moves.map((m:any)=>[m[0],m[1]])});n++;}
ok(room().state.over,"game finished in "+n+" turns, winner "+room().state.winner);
ok(db.profiles[0].games===1,"stats counted");
await handle({action:"rematch",code:r.code,token:r.token});ok(!room().state.over,"rematch");
// friends: create + join
const a=await handle({action:"create",name:"x",avatar:"🐼"});const b=await handle({action:"join",code:a.code,name:"y",avatar:"🐼"});
const f=db.tawla_rooms.find((x:any)=>x.code===a.code);ok(f.status==="playing"&&!f.seats[1].bot,"friend joined");
const other=f.state.cur===0?b:a;ok(/دورك/.test(await err(()=>handle({action:"play",code:a.code,token:other.token,moves:[]}))),"turn enforced");
// quick
const q1=await handle({action:"quick",name:"q1",avatar:"🐼"});const q2=await handle({action:"quick",name:"q2",avatar:"🐼"});
ok(q1.code===q2.code&&q2.seat===1,"quick pairs two players");
const q3=await handle({action:"quick",name:"q3",avatar:"🐼"});
db.tawla_rooms.find((x:any)=>x.code===q3.code).starts_at=new Date(Date.now()-1000).toISOString();
await handle({action:"autostart",code:q3.code,token:q3.token});ok(db.tawla_rooms.find((x:any)=>x.code===q3.code).seats[1].bot,"quick falls back to bot");
// leave mid game -> bot
await handle({action:"leave",code:a.code,token:a.token});const g=db.tawla_rooms.find((x:any)=>x.code===a.code);ok(g.seats[0].away,"leaver replaced by bot");
console.log("ALL OK");
