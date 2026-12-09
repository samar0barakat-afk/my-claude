import { handle } from "./fn.ts"; import { handle as meta } from "./meta_fn.ts"; import { db } from "./mock.mjs";
const ok=(c:any,m:string)=>{if(!c)throw new Error("FAIL "+m);console.log("ok",m);};
const tryErr=async(f:any)=>{try{await f();return null}catch(e:any){return e.message}};
// accounts
const reg=async(u:string)=>(await handle({action:"register",username:u,password:"secret1",name:u})).session;
const sA=await reg("aaa"),sB=await reg("bbb"),sC=await reg("ccc"),sD=await reg("ddd"),sE=await reg("eee");
const a=await handle({action:"quick",session:sA,mode:"classic",stake:0});
const b=await handle({action:"quick",session:sB,mode:"classic",stake:0});
ok(a.code===b.code&&b.seat===2,"second player joins same public table");
const c=await handle({action:"quick",name:"ضيف",avatar:"🐼",mode:"complex",stake:0});
ok(c.code!==a.code,"different mode gets its own table");
const a2=await handle({action:"quick",session:sA,mode:"classic",stake:0});
ok(a2.code!==a.code,"same account not seated twice at a table");
ok(/لسه/.test(await tryErr(()=>handle({action:"autostart",code:a.code,token:a.token}))),"autostart waits");
ok(/صاحب/.test(await tryErr(()=>handle({action:"start",code:a.code,token:a.token}))),"no manual start on public");
db.rooms.find((r:any)=>r.code===a.code).starts_at=new Date(Date.now()-1000).toISOString();
await handle({action:"autostart",code:a.code,token:b.token});
let r=db.rooms.find((x:any)=>x.code===a.code);ok(r.status==="playing"&&r.seats.filter((s:any)=>s.bot).length===2,"autostart fills 2 bots");
// full table starts immediately, staked
const q=[];for(const s of [sB,sC,sD,sE])q.push(await handle({action:"quick",session:s,mode:"classic",stake:100}));
r=db.rooms.find((x:any)=>x.code===q[0].code);ok(q.every(x=>x.code===q[0].code)&&r.status==="playing","4 players → instant start");
ok(db.profiles.find((p:any)=>p.username==="ccc").coins===900,"stake paid");
ok(/حساب/.test(await tryErr(()=>handle({action:"quick",name:"x",avatar:"🐼",mode:"classic",stake:100}))),"guest can't stake");
// lobby leave of seat 0 on public table keeps room
const g1=await handle({action:"quick",name:"g1",avatar:"🐼",mode:"complex",stake:0}); // joins c's table
ok(g1.code===c.code,"guest joins guest table");
await handle({action:"leave",code:c.code,token:c.token});
ok(db.rooms.some((x:any)=>x.code===c.code),"public table survives host leaving");
await handle({action:"leave",code:c.code,token:g1.token});
ok(!db.rooms.some((x:any)=>x.code===c.code),"empty public table removed");
// reports: B,C,D report E (all at q table) → ban
for(const s of [sB,sC,sD]) await meta({action:"report",session:s,code:q[0].code,seat:3,reason:"شتيمة أو قلة أدب"});
ok(db.reports.length===3,"3 reports");
const e=db.profiles.find((p:any)=>p.username==="eee");ok(e.banned_until&&new Date(e.banned_until)>new Date(),"auto ban after 3");
ok(/موقوف/.test(await tryErr(()=>handle({action:"quick",session:sE,mode:"classic",stake:0}))),"banned can't quick");
ok(!(await tryErr(()=>handle({action:"create",session:sE,mode:"classic",stake:0}))),"banned can still play bots");
ok((await meta({action:"ping",session:sE})).bannedUntil,"ping shows ban");
ok(/لعبت معاه/.test(await tryErr(()=>meta({action:"report",session:sA,code:q[0].code,seat:3,reason:"غش أو تلاعب"}))),"can't report from outside table");
ok(/اختار/.test(await tryErr(()=>meta({action:"report",session:sB,code:q[0].code,seat:3,reason:"x"}))),"reason validated");
ok((await meta({action:"report",session:sB,code:q[0].code,seat:3,reason:"غش أو تلاعب"})).already,"dup report ignored");
console.log("ALL OK");
