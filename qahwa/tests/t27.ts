import { handle } from "./cards_fn.ts"; import { handle as game } from "./fn.ts"; import { db } from "./mock.mjs";
const ok=(c:any,m:string)=>{if(!c)throw new Error("FAIL "+m);console.log("ok",m);};
const err=async(f:any)=>{try{await f();return null}catch(e:any){return e.message}};
const s=(await game({action:"register",username:"ccc",password:"secret1",name:"ccc"})).session;
const room=(c:string)=>db.cards_rooms.find((x:any)=>x.code===c), sec=(c:string)=>db.cards_secrets.find((x:any)=>x.room_id===room(c).id);
for(const [g,o] of [["trix",{mode:"trix"}],["trix",{mode:"complex"}],["tarneeb",{}],["basra",{n:2}],["basra",{n:4}],["hand",{}]] as any){
  const r=await handle({action:"create",bots:true,game:g,...o,session:s});
  const R=room(r.code);ok(R.status==="playing"&&R.seats.length===R.n,`${g} ${JSON.stringify(o)} starts with ${R.n}`);
  ok(!JSON.stringify(R.state).includes('"hands"'),"no hands in public state");
  let k=0,first=true;
  while(!room(r.code).state.over&&k<3000){const G=sec(r.code).game;if(G.cur!==0)throw "not my turn "+G.cur;
    const h=await handle({action:"hand",code:r.code,token:r.token});if(!h.legal.length)throw "no legal";
    if(first){ok(/مش مسموحة/.test(await err(()=>handle({action:"play",code:r.code,token:r.token,id:"zz"}))),"illegal rejected");first=false;}
    const pickId=h.legal[Math.floor(Math.random()*h.legal.length)].id;
    await handle({action:"play",code:r.code,token:r.token,id:pickId});k++;}
  const S=room(r.code).state;ok(S.over&&S.winners?.length,`${g} finished after ${k} actions, winners ${S.winners}`);
  await handle({action:"rematch",code:r.code,token:r.token});ok(!room(r.code).state.over,"rematch");
}
ok(db.profiles[0].games===6,"stats");
const q1=await handle({action:"quick",game:"tarneeb",name:"a",avatar:"🐼"}),q2=await handle({action:"quick",game:"tarneeb",name:"b",avatar:"🐼"});
ok(q1.code===q2.code,"quick pairs");const q3=await handle({action:"quick",game:"trix",mode:"complex",name:"c",avatar:"🐼"});ok(q3.code!==q1.code,"different kinds apart");
room(q1.code).starts_at=new Date(Date.now()-1000).toISOString();await handle({action:"autostart",code:q1.code,token:q1.token});ok(room(q1.code).status==="playing","autostart");
const G=sec(q1.code).game;if(!room(q1.code).seats[G.cur].bot){G.deadline=Date.now()-5000;await handle({action:"timeout",code:q1.code,token:q1.token});ok(room(q1.code).seats.some((x:any)=>x.away),"timeout->bot");}
const x=await handle({action:"create",game:"basra",n:2,name:"x",avatar:"🐼"});await handle({action:"join",code:x.code,name:"y",avatar:"🐼"});ok(room(x.code).status==="playing","2p basra starts on join");
console.log("ALL OK");
